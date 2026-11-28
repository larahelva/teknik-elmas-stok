"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { anahtarOzeti, anahtarUret } from "@/lib/excelAnahtar";
import { zodHatasi, type FormDurumu } from "@/lib/formDurumu";
import { denetimKaydet } from "@/server/denetim";

const adSemasi = z.object({ ad: z.string().trim().min(2, "Bu anahtarın nerede kullanılacağını yazın.").max(80, "En fazla 80 karakter.") });

export type AnahtarDurumu = FormDurumu & { yeniAnahtar?: string };

export async function anahtarOlustur(_o: AnahtarDurumu | undefined, fd: FormData): Promise<AnahtarDurumu> {
  const ben = await izinGerekli("excel.yonet");
  const s = adSemasi.safeParse({ ad: fd.get("ad") ?? "" });
  if (!s.success) return zodHatasi(s.error);
  const anahtar = anahtarUret();
  await db.excelAnahtari.create({ data: { ad: s.data.ad, anahtarOzet: anahtarOzeti(anahtar), olusturanId: ben.id } });
  await denetimKaydet({ islem: "EXCEL_ANAHTARI_OLUSTURMA", kullanici: ben, hedef: `Excel anahtarı: ${s.data.ad}` });
  revalidatePath("/yonetim/excel");
  return { basarili: "Anahtar oluşturuldu.", yeniAnahtar: anahtar, zaman: Date.now() };
}

export async function anahtarIptal(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const ben = await izinGerekli("excel.yonet");
  const id = String(fd.get("id") ?? "");
  const k = await db.excelAnahtari.update({ where: { id }, data: { iptalTarihi: new Date() } });
  await denetimKaydet({ islem: "EXCEL_ANAHTARI_IPTAL", kullanici: ben, hedef: `Excel anahtarı: ${k.ad}` });
  revalidatePath("/yonetim/excel");
  return { basarili: "Anahtar iptal edildi.", zaman: Date.now() };
}
