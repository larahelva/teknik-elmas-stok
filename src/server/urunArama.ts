import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { aramaKaliplari } from "@/lib/aramaMetni";

// Postgres tarafında aynı dönüşüm: Türkçe harfler → İngilizce karşılıkları, küçük harf
const AD = Prisma.sql`translate(lower(translate(ad, 'İI', 'iı')), 'çğıöşüâîû', 'cgiosuaiu')`;
const NO = Prisma.sql`translate(lower(translate("urunNo", 'İI', 'iı')), 'çğıöşüâîû', 'cgiosuaiu')`;
const BARKOD = Prisma.sql`lower(coalesce(barkod, ''))`;

/**
 * Ad, ürün no veya barkodda geçen ürünlerin id'leri (Türkçe karakter duyarsız).
 * Birden fazla kelime yazılırsa her kelime eşleşmelidir ("cam matkap 12").
 */
export async function urunIdleriniAra(q: string, limit = 2000): Promise<string[]> {
  const kelimeler = aramaKaliplari(q);
  if (kelimeler.length === 0) return [];
  const kosullar = kelimeler.map(
    (kaliplar) =>
      Prisma.sql`(${Prisma.join(
        // Barkodda yalnızca baştan eşleşme ("12" yazınca 869-12-… barkodlu her ürün gelmesin)
        kaliplar.map((k) => Prisma.sql`${AD} LIKE ${k} OR ${NO} LIKE ${k} OR ${BARKOD} LIKE ${k.slice(1)}`),
        " OR ",
      )})`,
  );
  const satirlar = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM urun WHERE ${Prisma.join(kosullar, " AND ")} LIMIT ${limit}`;
  return satirlar.map((s) => s.id);
}
