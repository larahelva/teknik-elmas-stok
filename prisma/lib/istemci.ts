import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

export function istemci(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL tanımlı değil.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
