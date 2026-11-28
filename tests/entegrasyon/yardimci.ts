import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { testDbUrl } from "./kurulum";

export const dbVar = !!testDbUrl();

export function testIstemcisi() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: testDbUrl()!, max: 10 }) });
}

export async function temizle(db: PrismaClient) {
  await db.$executeRawUnsafe(
    `TRUNCATE stok_hareketi, teslimat_kalemi, teslimat, urun, kategori, birim, oturum, giris_denemesi, kullanici RESTART IDENTITY CASCADE`,
  );
}

export async function temelVeri(db: PrismaClient) {
  const kullanici = await db.kullanici.create({ data: { kullaniciAdi: "test", adSoyad: "Test", sifreHash: "x", rol: "CALISAN" } });
  const adet = await db.birim.create({ data: { ad: "Adet", kisaltma: "adet", ondalikIzinli: false } });
  const kg = await db.birim.create({ data: { ad: "Kilogram", kisaltma: "kg", ondalikIzinli: true } });
  return { kullanici, adet, kg };
}
