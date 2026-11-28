"use server";
import { revalidatePath } from "next/cache";
import { izinGerekli } from "@/lib/auth/oturum";
import { formVerisi, zodHatasi, type FormDurumu } from "@/lib/formDurumu";
import { birimSemasi, kategoriSemasi } from "@/lib/validasyon/urun";
import { IsKuraliHatasi } from "@/server/hatalar";
import * as servis from "@/server/tanimServisi";
import { db } from "@/lib/db";
import { denetimKaydet } from "@/server/denetim";
import type { DenetimIslemiAdi } from "@/lib/etiketlerDenetim";
import type { OturumKullanicisi } from "@/lib/auth/oturum";

async function calistir(
  is: () => Promise<unknown>,
  mesaj: string,
  kayit: { yapan: OturumKullanicisi; islem: DenetimIslemiAdi; hedef: string },
): Promise<FormDurumu> {
  try {
    await is();
  } catch (e) {
    if (e instanceof IsKuraliHatasi) return { hata: e.message, zaman: Date.now() };
    throw e;
  }
  await denetimKaydet({ islem: kayit.islem, kullanici: kayit.yapan, hedef: kayit.hedef });
  revalidatePath("/yonetim/tanimlar");
  revalidatePath("/urunler");
  return { basarili: mesaj, zaman: Date.now() };
}

export async function kategoriKaydet(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("tanim.yonet");
  const s = kategoriSemasi.safeParse(formVerisi(fd));
  if (!s.success) return zodHatasi(s.error);
  return calistir(() => servis.kategoriKaydet(s.data), s.data.id ? "Kategori güncellendi." : "Kategori eklendi.", {
    yapan,
    islem: "KATEGORI_KAYDETME",
    hedef: `Kategori: ${s.data.ad}`,
  });
}

export async function kategoriSil(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("tanim.yonet");
  const id = String(fd.get("id"));
  const k = await db.kategori.findUnique({ where: { id }, select: { ad: true } });
  return calistir(() => servis.kategoriSil(id), "Kategori silindi.", { yapan, islem: "KATEGORI_SILME", hedef: `Kategori: ${k?.ad ?? id}` });
}

export async function birimKaydet(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("tanim.yonet");
  const s = birimSemasi.safeParse(formVerisi(fd));
  if (!s.success) return zodHatasi(s.error);
  return calistir(() => servis.birimKaydet(s.data), s.data.id ? "Birim güncellendi." : "Birim eklendi.", {
    yapan,
    islem: "BIRIM_KAYDETME",
    hedef: `Birim: ${s.data.ad}`,
  });
}

export async function birimSil(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("tanim.yonet");
  const id = String(fd.get("id"));
  const b = await db.birim.findUnique({ where: { id }, select: { ad: true } });
  return calistir(() => servis.birimSil(id), "Birim silindi.", { yapan, islem: "BIRIM_SILME", hedef: `Birim: ${b?.ad ?? id}` });
}
