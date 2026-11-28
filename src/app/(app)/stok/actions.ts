"use server";
import { revalidatePath } from "next/cache";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { stokHareketSemasi, type StokHareketGirdisi } from "@/lib/validasyon/stok";
import { hareketKaydet } from "@/server/stok/hareket";
import { StokHatasi } from "@/server/stok/hesap";
import { urunIdleriniAra } from "@/server/urunArama";
import type { HareketSonucu, SeciliUrun } from "./tipler";
import { HAREKET_SECIMI, seciliUrunYap, sonHareketYap, URUN_SECIMI } from "./veri";

/** Otomatik tamamlama: ad, ürün no veya barkodda geçen aktif ürünler (en fazla 8). */
export async function urunAra(q: string): Promise<SeciliUrun[]> {
  await izinGerekli("stok.hareket");
  const aranan = q.trim().slice(0, 64);
  if (aranan.length < 1) return [];
  const idler = await urunIdleriniAra(aranan, 200);
  const urunler = await db.urun.findMany({
    where: { aktif: true, id: { in: idler } },
    select: URUN_SECIMI,
    orderBy: { urunNo: "asc" },
    take: 8,
  });
  // Ürün no'su arananla başlayanlar önce
  const k = aranan.toLocaleLowerCase("tr-TR");
  urunler.sort((a, b) => Number(!a.urunNo.toLocaleLowerCase("tr-TR").startsWith(k)) - Number(!b.urunNo.toLocaleLowerCase("tr-TR").startsWith(k)));
  return urunler.map(seciliUrunYap);
}

/** Barkod okuyucu / kamera / Enter: önce barkod, sonra ürün no ile birebir eşleşme. */
export async function urunBul(kod: string): Promise<{ urun: SeciliUrun } | { hata: string }> {
  await izinGerekli("stok.hareket");
  const k = kod.trim();
  if (!k) return { hata: "Barkod veya ürün no girin." };
  const urun =
    (await db.urun.findUnique({ where: { barkod: k }, select: { ...URUN_SECIMI, aktif: true } })) ??
    (await db.urun.findFirst({ where: { urunNo: { equals: k, mode: "insensitive" } }, select: { ...URUN_SECIMI, aktif: true } }));
  if (!urun) return { hata: `“${k}” ile eşleşen ürün bulunamadı.` };
  if (!urun.aktif) return { hata: `“${urun.ad}” pasif durumda; stok hareketi yapılamaz.` };
  return { urun: seciliUrunYap(urun) };
}

export async function hareketYap(girdi: StokHareketGirdisi): Promise<HareketSonucu> {
  const ben = await izinGerekli("stok.hareket");
  const s = stokHareketSemasi.safeParse(girdi);
  if (!s.success) {
    const ilk = s.error.issues[0];
    return { ok: false, hata: ilk?.message ?? "Geçersiz bilgi.", alan: ilk?.path[0]?.toString() };
  }
  const { urunId, tur, miktar, aciklama } = s.data;
  if (tur === "SAYIM_DUZELTME" && !izinVarMi(ben, "stok.sayimDuzeltme")) {
    return { ok: false, hata: "Sayım düzeltmesi için yönetici yetkisi gerekiyor." };
  }

  try {
    const h = await hareketKaydet(
      db,
      tur === "SAYIM_DUZELTME"
        ? { urunId, tur, sayilanStok: miktar, aciklama, kullaniciId: ben.id }
        : { urunId, tur, miktar, aciklama, kullaniciId: ben.id },
    );
    const [hareket, urun] = await Promise.all([
      db.stokHareketi.findUniqueOrThrow({ where: { id: h.id }, select: HAREKET_SECIMI }),
      db.urun.findUniqueOrThrow({ where: { id: urunId }, select: URUN_SECIMI }),
    ]);
    revalidatePath("/urunler");
    revalidatePath(`/urunler/${urunId}`);
    revalidatePath("/");
    return { ok: true, hareket: sonHareketYap(hareket), urun: seciliUrunYap(urun) };
  } catch (e) {
    if (e instanceof StokHatasi) return { ok: false, hata: e.message, alan: "miktar" };
    throw e;
  }
}
