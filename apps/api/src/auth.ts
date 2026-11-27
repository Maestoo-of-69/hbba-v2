import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { UserRole, UserStatus } from "./generated/prisma/client.js";
import { config } from "./config.js";
import { prisma } from "./prisma.js";

// Own cookie name: cookies are shared across ports on localhost, so reusing the
// original app's name would overwrite its session.
const COOKIE_NAME = "hbba2_session";
const SESSION_DAYS = 7;

// ver = User.sessionVersion at sign-in; bumping it in the DB revokes every older token.
type TokenPayload = { sub: string; ver: number };

export type AuthUser = { id: string; name: string; email: string; role: UserRole };

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

export function setSessionCookie(response: Response, userId: string, sessionVersion: number): void {
  const token = jwt.sign({ sub: userId, ver: sessionVersion } satisfies TokenPayload, config.JWT_SECRET, {
    expiresIn: `${SESSION_DAYS}d`,
  });
  response.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.COOKIE_SECURE,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(COOKIE_NAME, { path: "/" });
}

/** Payload of a valid token, or null (missing, expired, forged, or without `ver`). */
export function readSessionToken(request: Request): TokenPayload | null {
  const token: unknown = request.cookies?.[COOKIE_NAME];
  if (typeof token !== "string" || !token) return null;
  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    if (typeof payload === "string" || typeof payload.sub !== "string" || typeof payload.ver !== "number") return null;
    return { sub: payload.sub, ver: payload.ver };
  } catch {
    return null;
  }
}

export async function requireAuth(request: Request, response: Response, next: NextFunction): Promise<void> {
  const payload = readSessionToken(request);
  if (!payload) {
    if (request.cookies?.[COOKIE_NAME]) clearSessionCookie(response);
    response.status(401).json({ message: "Войдите в аккаунт, чтобы продолжить" });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, role: true, status: true, sessionVersion: true },
  });
  if (!user || user.status === UserStatus.BLOCKED || user.sessionVersion !== payload.ver) {
    clearSessionCookie(response);
    response.status(401).json({ message: "Сессия завершена. Войдите снова" });
    return;
  }
  request.authUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
}

export function requireAdmin(request: Request, response: Response, next: NextFunction): void {
  if (request.authUser?.role !== UserRole.ADMIN) {
    response.status(403).json({ message: "Недостаточно прав" });
    return;
  }
  next();
}
