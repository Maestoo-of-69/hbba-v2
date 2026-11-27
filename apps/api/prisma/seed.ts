import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "../src/generated/prisma/client.js";
import { loadLocalEnv } from "../src/env.js";

// Creates the administrator from ADMIN_* variables. Runs on every API start and
// is safe to repeat. It never promotes an existing client to admin.
loadLocalEnv();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

async function main(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL ?? "admin@hbba.local").trim().toLowerCase();
  const name = process.env.ADMIN_NAME ?? "Администратор HBBA";
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing && existing.role !== UserRole.ADMIN) {
    // Promoting would hand admin rights to whoever registered this email first.
    console.warn(`WARNING: ${email} is already a ${existing.role} account; not promoting it. Change ADMIN_EMAIL.`);
    return;
  }
  if (existing) {
    console.info(`Administrator is ready: ${email}`);
    return;
  }

  // Without a usable password the site still starts, just without an admin
  // (there is no default password). Set ADMIN_PASSWORD and redeploy to create it.
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 12) {
    console.warn("WARNING: ADMIN_PASSWORD is missing or shorter than 12 characters; the administrator was not created.");
    return;
  }

  const admin = await prisma.user.create({
    data: { email, name, passwordHash: await bcrypt.hash(password, 12), role: UserRole.ADMIN },
  });
  await prisma.auditLog.create({ data: { actorId: null, action: "ADMIN_CREATED", targetId: admin.id, metadata: { email } } });
  console.info(`Administrator created: ${email}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
