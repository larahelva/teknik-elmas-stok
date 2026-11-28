"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { TESLIMAT_DURUM_ADLARI, type TeslimatDurumuAdi } from "@/lib/etiketler";
import { teslimatSemasi, type TeslimatGirdisi } from "@/lib/validasyon/teslimat";
import { denetimKaydet } from "@/server/denetim";
import { IsKuraliHatasi } from "@/server/hatalar";
import { teslimEt as teslimEtCekirdek, TeslimatHatasi } from "@/server/teslimat/teslimEt";
import * as servis from "@/server/teslimatServisi";
import { urunIdleriniAra } from "@/server/urunArama";

export type TeslimatKayitSonucu = { hata?: string; alanHatalari?: Record<string, string> };

function yenile(id?: string) {
  revalidatePath("/teslimatlar");
  if (id) revalidatePath(`/teslimatlar/${id}`);
  revalidatePath("/");
}

/** Takvim: verilen aralıktaki teslimatlar (stok yetmeyenler işaretli) */
export async function teslimatOlaylari(baslangic: string, bitis: string) {
  await izinGerekli("teslimat.goruntule");
  const gun = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
  if (!gun.safeParse(baslangic).success || !gun.safeParse(bitis).success) return [];
  return servis.takvimOlaylari(baslangic, bitis);
}

/** Teslimat formunda ürün seçimi için arama */
export async function teslimatUrunAra(q: string) {
  await izinGerekli("teslimat.yonet");
  if (q.trim().length < 1) return [];
  const idler = await urunIdleriniAra(q, 200);
  const urunler = await db.urun.findMany({
    where: { aktif: true, id: { in: idler } },
    select: { id: true, urunNo: true, ad: true, mevcutStok: true, birim: { select: { kisaltma: true, ondalikIzinli: true } } },
    orderBy: { urunNo: "asc" },
    take: 8,
  });
  return urunler.map((u) => ({
    id: u.id,
    urunNo: u.urunNo,
    ad: u.ad,
    mevcutStok: u.mevcutStok.toString(),
    birim: u.birim.kisaltma,
    ondalikIzinli: u.birim.ondalikIzinli,
  }));
}

export async function teslimatKaydet(girdi: TeslimatGirdisi): Promise<TeslimatKayitSonucu> {
  const ben = await izinGerekli("teslimat.yonet");
  const s = teslimatSemasi.safeParse(girdi);
  if (!s.success) {
    const alanHatalari: Record<string, string> = {};
    for (const i of s.error.issues) alanHatalari[i.path.join(".")] ??= i.message;
    return { hata: "Lütfen işaretli alanları düzeltin.", alanHatalari };
  }
  let id: string;
  try {
    id = (await servis.teslimatKaydet(s.data, ben.id)).id;
  } catch (e) {
    if (e instanceof IsKuraliHatasi) return { hata: e.message, alanHatalari: e.alan ? { [e.alan]: e.message } : undefined };
    servis.benzersizlikHatasi(e);
  }
  await denetimKaydet({
    islem: s.data.id ? "TESLIMAT_GUNCELLEME" : "TESLIMAT_EKLEME",
    kullanici: ben,
    hedef: `Teslimat: ${s.data.musteriAdi} (${s.data.teslimTarihi})`,
    ayrinti: { kalemSayisi: s.data.kalemler.length },
  });
  yenile(id);
  redirect(`/teslimatlar/${id}?kaydedildi=1`);
}

export type IslemSonucu = { hata?: string; basarili?: string; zaman?: number };

export async function teslimatDurumDegistir(_o: IslemSonucu | undefined, fd: FormData): Promise<IslemSonucu> {
  const ben = await izinGerekli("teslimat.durumDegistir");
  const id = String(fd.get("id") ?? "");
  const durum = String(fd.get("durum") ?? "") as TeslimatDurumuAdi;
  if (!(durum in TESLIMAT_DURUM_ADLARI) || durum === "TESLIM_EDILDI") return { hata: "Geçersiz durum.", zaman: Date.now() };
  try {
    const t = await servis.durumDegistir(id, durum);
    await denetimKaydet({ islem: "TESLIMAT_DURUM", kullanici: ben, hedef: `Teslimat: ${t.musteriAdi}`, ayrinti: { onceki: t.durum, yeni: durum } });
  } catch (e) {
    if (e instanceof IsKuraliHatasi) return { hata: e.message, zaman: Date.now() };
    throw e;
  }
  yenile(id);
  return { basarili: `Durum: ${TESLIMAT_DURUM_ADLARI[durum]}`, zaman: Date.now() };
}

export async function teslimatiTeslimEt(_o: IslemSonucu | undefined, fd: FormData): Promise<IslemSonucu> {
  const ben = await izinGerekli("teslimat.durumDegistir");
  const id = String(fd.get("id") ?? "");
  try {
    const r = await teslimEtCekirdek(db, id, ben.id);
    await denetimKaydet({
      islem: "TESLIMAT_TESLIM_EDILDI",
      kullanici: ben,
      hedef: `Teslimat: ${r.musteriAdi}`,
      ayrinti: { stokCikisi: r.hareketSayisi },
    });
  } catch (e) {
    if (e instanceof TeslimatHatasi) return { hata: e.message, zaman: Date.now() };
    throw e;
  }
  yenile(id);
  revalidatePath("/urunler");
  revalidatePath("/hareketler");
  return { basarili: "Teslim edildi. Stok çıkışları kaydedildi.", zaman: Date.now() };
}

export async function teslimatSil(_o: IslemSonucu | undefined, fd: FormData): Promise<IslemSonucu> {
  const ben = await izinGerekli("teslimat.yonet");
  const id = String(fd.get("id") ?? "");
  try {
    const t = await servis.teslimatSil(id);
    await denetimKaydet({ islem: "TESLIMAT_SILME", kullanici: ben, hedef: `Teslimat: ${t.musteriAdi}` });
  } catch (e) {
    if (e instanceof IsKuraliHatasi) return { hata: e.message, zaman: Date.now() };
    throw e;
  }
  yenile();
  redirect("/teslimatlar?silindi=1");
}
