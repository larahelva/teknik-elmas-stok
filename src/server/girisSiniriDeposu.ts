import "server-only";
import { db } from "@/lib/db";
import type { PrismaClient } from "@/generated/prisma/client";
import { engelli, hataUygula, type SinirDeposu } from "@/lib/auth/girisSiniri";

const ESKI_KAYIT_MS = 24 * 60 * 60 * 1000;

/**
 * Veritabanında tutulan hatalı deneme sınırı. Bellekte tutulsaydı her sunucu örneği
 * (Netlify'da her fonksiyon örneği) kendi sayacını tutar ve sınır aşılabilirdi.
 */
export function veritabaniSiniri(db: PrismaClient): SinirDeposu {
  return {
    async engelliMi(anahtar) {
      const k = await db.girisDenemesi.findUnique({ where: { anahtar } });
      return engelli(
        k && { hatalar: [], kilitBitis: k.kilitBitis?.getTime() },
        Date.now(),
      );
    },

    async hataKaydet(anahtar) {
      await db.$transaction(async (tx) => {
        // Satır yoksa oluştur, sonra kilitle: aynı anda gelen hatalı denemeler sırayla sayılır
        await tx.$executeRaw`INSERT INTO "giris_denemesi" ("anahtar", "guncelleme") VALUES (${anahtar}, now()) ON CONFLICT DO NOTHING`;
        await tx.$queryRaw`SELECT 1 FROM "giris_denemesi" WHERE "anahtar" = ${anahtar} FOR UPDATE`;
        const k = await tx.girisDenemesi.findUniqueOrThrow({
          where: { anahtar },
        });
        const yeni = hataUygula(
          {
            hatalar: k.hatalar.map((d) => d.getTime()),
            kilitBitis: k.kilitBitis?.getTime(),
          },
          Date.now(),
        );
        await tx.girisDenemesi.update({
          where: { anahtar },
          data: {
            hatalar: yeni.hatalar.map((t) => new Date(t)),
            kilitBitis: yeni.kilitBitis ? new Date(yeni.kilitBitis) : null,
          },
        });
      });
      // Eski kayıtları temizle (tablo küçük kalsın)
      await db.girisDenemesi.deleteMany({
        where: { guncelleme: { lt: new Date(Date.now() - ESKI_KAYIT_MS) } },
      });
    },

    async temizle(anahtar) {
      await db.girisDenemesi.deleteMany({ where: { anahtar } });
    },
  };
}

export const girisSiniri = veritabaniSiniri(db);
