import "server-only";
import { db } from "@/lib/db";
import { IsKuraliHatasi } from "./hatalar";

async function adKullaniliyor(model: "kategori" | "birim", ad: string, haricId?: string) {
  const where = { ad: { equals: ad, mode: "insensitive" as const }, ...(haricId ? { id: { not: haricId } } : {}) };
  return model === "kategori" ? (await db.kategori.count({ where })) > 0 : (await db.birim.count({ where })) > 0;
}

export async function kategoriKaydet(v: { id?: string; ad: string }) {
  if (await adKullaniliyor("kategori", v.ad, v.id)) throw new IsKuraliHatasi(`"${v.ad}" adında bir kategori zaten var.`);
  if (v.id) await db.kategori.update({ where: { id: v.id }, data: { ad: v.ad } });
  else await db.kategori.create({ data: { ad: v.ad } });
}

export async function kategoriSil(id: string) {
  const sayi = await db.urun.count({ where: { kategoriId: id } });
  if (sayi > 0) throw new IsKuraliHatasi(`Bu kategoride ${sayi} ürün var. Önce ürünlerin kategorisini değiştirin.`);
  await db.kategori.delete({ where: { id } });
}

export async function birimKaydet(v: { id?: string; ad: string; kisaltma: string; ondalikIzinli: boolean }) {
  if (await adKullaniliyor("birim", v.ad, v.id)) throw new IsKuraliHatasi(`"${v.ad}" adında bir birim zaten var.`);
  if (v.id) {
    if (!v.ondalikIzinli) {
      // Ondalık stoğu olan ürün varken birim "tam sayı"ya çevrilemez
      const ondalikli = await db.$queryRaw<{ n: bigint }[]>`
        SELECT count(*) AS n FROM urun WHERE "birimId" = ${v.id} AND ("mevcutStok" % 1 <> 0 OR "minStok" % 1 <> 0)`;
      if (Number(ondalikli[0]?.n ?? 0) > 0) {
        throw new IsKuraliHatasi("Bu birimde ondalıklı stoğu olan ürünler var; ondalık izni kaldırılamaz.");
      }
    }
    await db.birim.update({ where: { id: v.id }, data: { ad: v.ad, kisaltma: v.kisaltma, ondalikIzinli: v.ondalikIzinli } });
  } else {
    await db.birim.create({ data: { ad: v.ad, kisaltma: v.kisaltma, ondalikIzinli: v.ondalikIzinli } });
  }
}

export async function birimSil(id: string) {
  const sayi = await db.urun.count({ where: { birimId: id } });
  if (sayi > 0) throw new IsKuraliHatasi(`Bu birimi kullanan ${sayi} ürün var; silinemez.`);
  await db.birim.delete({ where: { id } });
}
