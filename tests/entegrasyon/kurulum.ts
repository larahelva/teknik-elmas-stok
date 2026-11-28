// Vitest globalSetup: test veritabanına migration'ları uygular.
import "dotenv/config";
import { execSync } from "node:child_process";

export function testDbUrl(): string | undefined {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return undefined;
  if (url === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL, DATABASE_URL ile aynı olamaz.");
  if (!new URL(url).pathname.includes("test")) throw new Error("Güvenlik: test veritabanı adında 'test' geçmeli.");
  return url;
}

export default function setup() {
  const url = testDbUrl();
  if (!url) {
    console.warn("⚠ TEST_DATABASE_URL tanımlı değil; veritabanı testleri atlanacak.");
    return;
  }
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
}
