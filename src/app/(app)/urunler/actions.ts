"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { izinGerekli } from "@/lib/auth/oturum";
import { formVerisi, zodHatasi, type FormDurumu } from "@/lib/formDurumu";
import { urunEkleSemasi, urunGuncelleSemasi } from "@/lib/validasyon/urun";
import { IsKuraliHatasi } from "@/server/hatalar";
import { db } from "@/lib/db";
import { denetimKaydet } from "@/server/denetim";
import * as servis from "@/server/urunServisi";

async function urunEtiketi(id: string) {
  const u = await db.urun.findUnique({ where: { id }, select: { urunNo: true, ad: true } });
  return u ? `Ürün: ${u.urunNo} – ${u.ad}` : `Ürün: ${id}`;
}

function hataDurumu(e: unknown, degerler: Record<string, string>): FormDurumu {
  if (!(e instanceof IsKuraliHatasi)) throw e;
  return {
    hata: e.alan ? "Lütfen işaretli alanları düzeltin." : e.message,
    alanHatalari: e.alan ? { [e.alan]: [e.message] } : undefined,
    degerler,
    zaman: Date.now(),
  };
}

export async function urunEkle(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const ben = await izinGerekli("urun.ekle");
  const veri = formVerisi(fd);
  const s = urunEkleSemasi.safeParse(veri);
  if (!s.success) return { ...zodHatasi(s.error), degerler: veri };
  let id: string;
  try {
    id = (await servis.urunEkle(s.data, ben.id)).id;
  } catch (e) {
    return hataDurumu(e, veri);
  }
  await denetimKaydet({ islem: "URUN_EKLEME", kullanici: ben, hedef: `Ürün: ${s.data.urunNo} – ${s.data.ad}`, ayrinti: { acilisStogu: s.data.acilisStogu } });
  revalidatePath("/urunler");
  redirect(`/urunler/${id}?kaydedildi=1`);
}

export async function urunGuncelle(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const ben = await izinGerekli("urun.duzenle");
  const veri = formVerisi(fd);
  const s = urunGuncelleSemasi.safeParse(veri);
  if (!s.success) return { ...zodHatasi(s.error), degerler: veri };
  const { id, ...alanlar } = s.data;
  try {
    await servis.urunGuncelle(id, alanlar);
  } catch (e) {
    return hataDurumu(e, veri);
  }
  await denetimKaydet({ islem: "URUN_GUNCELLEME", kullanici: ben, hedef: `Ürün: ${alanlar.urunNo} – ${alanlar.ad}` });
  revalidatePath("/urunler");
  redirect(`/urunler/${id}?kaydedildi=1`);
}

export async function urunAktiflik(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const ben = await izinGerekli("urun.yonet");
  const id = String(fd.get("id") ?? "");
  const aktif = fd.get("aktif") === "1";
  await servis.urunAktiflikDegistir(id, aktif);
  await denetimKaydet({ islem: "URUN_AKTIFLIK", kullanici: ben, hedef: await urunEtiketi(id), ayrinti: { aktif } });
  revalidatePath("/urunler");
  revalidatePath(`/urunler/${id}`);
  return { basarili: aktif ? "Ürün aktif edildi." : "Ürün pasife alındı.", zaman: Date.now() };
}

export async function urunSil(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const ben = await izinGerekli("urun.yonet");
  const id = String(fd.get("id") ?? "");
  const etiket = await urunEtiketi(id);
  try {
    await servis.urunSil(id);
  } catch (e) {
    return hataDurumu(e, {});
  }
  await denetimKaydet({ islem: "URUN_SILME", kullanici: ben, hedef: etiket });
  revalidatePath("/urunler");
  redirect("/urunler?silindi=1");
}
