"use server";
import { db } from "@/lib/db";
import { oturumGerekli, oturumOlustur, kullanicininOturumlariniSil } from "@/lib/auth/oturum";
import { sifreDogrula, sifreHashle } from "@/lib/auth/sifre";
import { formVerisi, zodHatasi, type FormDurumu } from "@/lib/formDurumu";
import { sifreDegistirSemasi } from "@/lib/validasyon/kullanici";
import { denetimKaydet } from "@/server/denetim";

export async function sifreDegistir(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const ben = await oturumGerekli();
  const s = sifreDegistirSemasi.safeParse(formVerisi(fd));
  if (!s.success) return zodHatasi(s.error);

  const k = await db.kullanici.findUniqueOrThrow({ where: { id: ben.id } });
  if (!(await sifreDogrula(k.sifreHash, s.data.mevcutSifre))) {
    return { hata: "Mevcut şifre hatalı.", alanHatalari: { mevcutSifre: ["Mevcut şifre hatalı."] }, zaman: Date.now() };
  }
  await db.kullanici.update({ where: { id: ben.id }, data: { sifreHash: await sifreHashle(s.data.yeniSifre) } });
  // Diğer cihazlardaki oturumları kapat, bu cihazda yeni oturum aç
  await kullanicininOturumlariniSil(ben.id);
  await oturumOlustur(ben.id);
  await denetimKaydet({ islem: "SIFRE_DEGISTIRME", kullanici: ben });
  return { basarili: "Şifreniz değiştirildi. Diğer cihazlardaki oturumlarınız kapatıldı.", zaman: Date.now() };
}
