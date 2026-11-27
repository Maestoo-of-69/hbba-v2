import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import multer from "multer";
import pdf from "pdf-parse/lib/pdf-parse.js";
import bcrypt from "bcryptjs";
import { z, ZodError } from "zod";
import { Prisma, UserRole, UserStatus } from "./generated/prisma/client.js";
import { config } from "./config.js";
import { prisma } from "./prisma.js";
import { HttpError, asyncRoute } from "./http.js";
import { clearSessionCookie, readSessionToken, requireAdmin, requireAuth, setSessionCookie } from "./auth.js";
import { createRateLimiter, emailFromBody } from "./rate-limit.js";
import { analyzeSymptoms, ConsistencyError, RED_FLAG_DEFINITIONS, ZONE_DEFINITIONS, type AnalysisInput } from "./expert-engine.js";
import { RULES } from "./knowledge/rules.js";
import { ORGS, pageRef } from "./knowledge/sources.js";

const app = express();

// Browser -> Next.js (web) -> API. Trusting loopback/private proxies makes
// request.ip the real client IP (from X-Forwarded-For), which the rate limits use.
app.set("trust proxy", "loopback, uniquelocal");
app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// CSRF guard on top of SameSite=Lax: a state-changing request that names a
// foreign Origin is refused. Requests without Origin (curl, health checks) pass.
app.use((request, response, next) => {
  const origin = request.get("origin");
  if (["GET", "HEAD", "OPTIONS"].includes(request.method) || !origin) return next();
  if (config.WEB_ORIGINS.includes(origin.replace(/\/$/, ""))) return next();
  response.status(403).json({ message: "Запрос с другого сайта отклонён" });
});

const publicUserSelect = { id: true, name: true, email: true, role: true, status: true, createdAt: true } as const;

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Введите email в формате name@example.com"),
  password: z.string().min(8, "Пароль должен быть не короче 8 символов").max(128, "Пароль слишком длинный"),
});

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", service: "HBBA API", version: "3.0.0" });
});

// --- Public knowledge base: what the rules check and which pages back them ---
app.get("/api/knowledge", (_request, response) => {
  response.json({
    orgs: ORGS,
    rules: RULES.map((rule) => ({
      id: rule.id,
      level: rule.level,
      trigger: rule.redFlag ? "Красный флаг" : "Описание симптомов",
      finding: rule.finding,
      basis: rule.basis,
      sources: rule.sources.map(pageRef),
    })),
  });
});

// --- Auth ---
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const clientIp = (request: Request) => request.ip ?? "unknown";
const tooManyLogins = "Слишком много попыток входа. Подождите 15 минут и попробуйте снова";
const loginLimiters = [
  createRateLimiter({ windowMs: FIFTEEN_MINUTES_MS, max: 10, key: (request) => `${emailFromBody(request)}|${clientIp(request)}`, message: tooManyLogins }),
  createRateLimiter({ windowMs: FIFTEEN_MINUTES_MS, max: 50, key: clientIp, message: tooManyLogins }),
];
const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  key: clientIp,
  message: "Слишком много регистраций с этого адреса. Попробуйте через час",
});

app.post("/api/auth/register", registerLimiter, asyncRoute(async (request, response) => {
  const body = credentialsSchema
    .extend({ name: z.string().trim().min(2, "Имя должно быть не короче 2 символов").max(80, "Имя слишком длинное") })
    .parse(request.body);
  const existing = await prisma.user.findUnique({ where: { email: body.email }, select: { id: true } });
  if (existing) throw new HttpError(409, "Этот email уже зарегистрирован. Войдите или используйте другой");

  const { sessionVersion, ...user } = await prisma.user.create({
    data: { name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12) },
    select: { ...publicUserSelect, sessionVersion: true },
  });
  setSessionCookie(response, user.id, sessionVersion);
  response.status(201).json({ user });
}));

app.post("/api/auth/login", ...loginLimiters, asyncRoute(async (request, response) => {
  const body = credentialsSchema.parse(request.body);
  const found = await prisma.user.findUnique({ where: { email: body.email } });
  if (!found || !(await bcrypt.compare(body.password, found.passwordHash))) {
    throw new HttpError(401, "Неверный email или пароль");
  }
  if (found.status === UserStatus.BLOCKED) throw new HttpError(403, "Аккаунт заблокирован администратором");

  setSessionCookie(response, found.id, found.sessionVersion);
  const { passwordHash: _hash, sessionVersion: _version, updatedAt: _updated, ...user } = found;
  response.json({ user });
}));

app.post("/api/auth/logout", asyncRoute(async (request, response) => {
  // Bumping sessionVersion invalidates every token issued earlier for this user.
  const payload = readSessionToken(request);
  if (payload) {
    await prisma.user.updateMany({ where: { id: payload.sub, sessionVersion: payload.ver }, data: { sessionVersion: { increment: 1 } } });
  }
  clearSessionCookie(response);
  response.status(204).send();
}));

app.get("/api/auth/me", requireAuth, (request, response) => {
  response.json({ user: request.authUser });
});

// --- Analyses ---
const zoneIds = new Set<string>(ZONE_DEFINITIONS.map((zone) => zone.id));
const redFlagIds = new Set<string>(RED_FLAG_DEFINITIONS.map((flag) => flag.id));
const analysisSchema = z.object({
  zones: z
    .array(z.string().refine((value) => zoneIds.has(value), "Неизвестная зона тела"))
    .min(1, "Выберите хотя бы одну зону на карте тела")
    .max(9),
  symptoms: z.string().trim().min(10, "Опишите симптомы подробнее — хотя бы 10 символов").max(5000, "Описание длиннее 5000 символов"),
  redFlags: z.array(z.string().refine((value) => redFlagIds.has(value), "Неизвестный красный флаг")).max(6).default([]),
  attachmentText: z.string().trim().max(20000).optional(),
});

const analysisListSelect = {
  id: true, zones: true, symptoms: true, redFlags: true, specialist: true, urgency: true, riskLevel: true, result: true, createdAt: true,
} as const;

app.post("/api/analyses", requireAuth, asyncRoute(async (request, response) => {
  const body = analysisSchema.parse(request.body) as AnalysisInput;
  const result = analyzeSymptoms(body);
  const analysis = await prisma.analysis.create({
    data: {
      userId: request.authUser!.id,
      zones: body.zones,
      symptoms: body.symptoms,
      redFlags: body.redFlags,
      attachmentText: body.attachmentText || null,
      specialist: result.specialist,
      urgency: result.urgency,
      riskLevel: result.riskLevel,
      result: result as unknown as Prisma.InputJsonValue,
    },
    select: analysisListSelect,
  });
  response.status(201).json({ analysis });
}));

app.get("/api/analyses", requireAuth, asyncRoute(async (request, response) => {
  const allUsers = request.authUser!.role === UserRole.ADMIN && request.query.scope === "all";
  const analyses = await prisma.analysis.findMany({
    where: allUsers ? undefined : { userId: request.authUser!.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: analysisListSelect,
  });
  response.json({ analyses });
}));

app.get("/api/analyses/:id", requireAuth, asyncRoute(async (request, response) => {
  const id = z.string().uuid("Неверный идентификатор").parse(request.params.id);
  const analysis = await prisma.analysis.findFirst({
    where: { id, ...(request.authUser!.role === UserRole.ADMIN ? {} : { userId: request.authUser!.id }) },
    select: analysisListSelect,
  });
  if (!analysis) throw new HttpError(404, "Оценка не найдена");
  response.json({ analysis });
}));

// --- File text extraction (PDF/TXT, 5 MB) ---
const MAX_TEXT = 20000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (file.mimetype === "application/pdf" || file.mimetype === "text/plain") callback(null, true);
    else callback(new HttpError(400, "Поддерживаются только файлы PDF и TXT"));
  },
});

app.post("/api/files/extract", requireAuth, upload.single("file"), asyncRoute(async (request, response) => {
  if (!request.file) throw new HttpError(400, "Файл не выбран");
  let rawText: string;
  if (request.file.mimetype === "application/pdf") {
    try {
      rawText = (await pdf(request.file.buffer)).text;
    } catch {
      throw new HttpError(400, "Не удалось прочитать PDF. Возможно, файл повреждён или защищён паролем");
    }
  } else {
    rawText = request.file.buffer.toString("utf8");
  }
  const text = rawText.replace(/\u0000/g, "").trim();
  if (!text) throw new HttpError(400, "В файле не найден текст. Сканы без текстового слоя не поддерживаются");
  response.json({ filename: request.file.originalname, text: text.slice(0, MAX_TEXT), truncated: text.length > MAX_TEXT });
}));

// --- Admin ---
app.get("/api/admin/overview", requireAuth, requireAdmin, asyncRoute(async (_request, response) => {
  const [users, activeClients, blocked, analyses, riskGroups, recent] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: UserRole.CLIENT, status: UserStatus.ACTIVE } }),
    prisma.user.count({ where: { status: UserStatus.BLOCKED } }),
    prisma.analysis.count(),
    prisma.analysis.groupBy({ by: ["riskLevel"], _count: { _all: true } }),
    prisma.analysis.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, symptoms: true, specialist: true, riskLevel: true, createdAt: true, user: { select: { name: true, email: true } } },
    }),
  ]);
  const byRisk = Object.fromEntries(riskGroups.map((group) => [group.riskLevel, group._count._all]));
  response.json({ stats: { users, activeClients, blocked, analyses, byRisk }, recent });
}));

app.get("/api/admin/users", requireAuth, requireAdmin, asyncRoute(async (_request, response) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { ...publicUserSelect, _count: { select: { analyses: true } } },
  });
  response.json({ users });
}));

app.patch("/api/admin/users/:id/status", requireAuth, requireAdmin, asyncRoute(async (request, response) => {
  const userId = z.string().uuid("Неверный идентификатор").parse(request.params.id);
  const { status } = z.object({ status: z.enum([UserStatus.ACTIVE, UserStatus.BLOCKED]) }).parse(request.body);
  if (userId === request.authUser!.id && status === UserStatus.BLOCKED) {
    throw new HttpError(400, "Нельзя заблокировать собственный аккаунт");
  }
  const user = await prisma.user.update({
    where: { id: userId },
    // Blocking also revokes the user's existing sessions.
    data: { status, ...(status === UserStatus.BLOCKED ? { sessionVersion: { increment: 1 } } : {}) },
    select: publicUserSelect,
  });
  await prisma.auditLog.create({
    data: { actorId: request.authUser!.id, action: "USER_STATUS_CHANGED", targetId: user.id, metadata: { status, email: user.email } },
  });
  response.json({ user });
}));

app.get("/api/admin/audit", requireAuth, requireAdmin, asyncRoute(async (_request, response) => {
  const entries = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, action: true, targetId: true, metadata: true, createdAt: true, actor: { select: { name: true, email: true } } },
  });
  response.json({ entries });
}));

app.use((_request, response) => {
  response.status(404).json({ message: "Маршрут не найден" });
});

// Client mistakes become 4xx with a readable message; anything else is a 500
// with no internal details in the response.
app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof ZodError) {
    return response.status(400).json({ message: error.issues[0]?.message ?? "Проверьте введённые данные" });
  }
  if (error instanceof HttpError) return response.status(error.status).json({ message: error.message });
  if (error instanceof ConsistencyError) return response.status(422).json({ message: error.message, details: error.details });
  if (error instanceof multer.MulterError) {
    return response.status(400).json({ message: error.code === "LIMIT_FILE_SIZE" ? "Файл больше 5 МБ" : "Не удалось загрузить файл" });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return response.status(404).json({ message: "Запись не найдена" });
  }
  // body-parser errors (broken JSON, too large) carry a 4xx status.
  const status = typeof error === "object" && error !== null && "status" in error ? Number(error.status) : 0;
  if (status >= 400 && status < 500) {
    return response.status(status).json({ message: status === 413 ? "Слишком большой запрос" : "Некорректный запрос" });
  }
  console.error(error);
  return response.status(500).json({ message: "Внутренняя ошибка сервера. Попробуйте позже" });
});

const server = app.listen(config.PORT, () => {
  console.info(`HBBA API listening on port ${config.PORT}`);
});

// Docker sends SIGTERM on stop: finish open requests, then close the DB pool.
process.on("SIGTERM", () => {
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
});
