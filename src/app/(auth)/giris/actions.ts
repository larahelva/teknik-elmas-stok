"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { girisSiniri } from "@/server/girisSiniriDeposu";
import { oturumOlustur } from "@/lib/auth/oturum";
import { sahteDogrulama, sifreDogrula } from "@/lib/auth/sifre";
import { formVerisi, type FormDurumu } from "@/lib/formDurumu";
import { girisSemasi } from "@/lib/validasyon/kullanici";
import { guvenliDonus } from "@/lib/guvenliDonus";
import { denetimKaydet, istemciIp } from "@/server/denetim";


export async function girisYap(_onceki: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const veri = formVerisi(fd);
  const sonuc = girisSemasi.safeParse(veri);
  const degerler = { kullaniciAdi: veri.kullaniciAdi ?? "" };
  if (!sonuc.success) return { hata: "Kullanıcı adı ve şifre gerekli.", degerler, zaman: Date.now() };

  const kullaniciAdi = sonuc.data.kullaniciAdi.toLocaleLowerCase("tr-TR");
  const ip = await istemciIp();
  const anahtar = `${ip}|${kullaniciAdi}`;

  if (await girisSiniri.engelliMi(anahtar)) {
    await denetimKaydet({ islem: "GIRIS_ENGELLENDI", kullaniciAdi });
    return { hata: "Çok fazla hatalı deneme yapıldı. Lütfen 5 dakika sonra tekrar deneyin.", degerler, zaman: Date.now() };
  }

  const kullanici = await db.kullanici.findUnique({ where: { kullaniciAdi } });
  const dogru = kullanici ? await sifreDogrula(kullanici.sifreHash, sonuc.data.sifre) : await sahteDogrulama(sonuc.data.sifre);

  if (!kullanici || !dogru) {
    await girisSiniri.hataKaydet(anahtar);
    await denetimKaydet({
      islem: "GIRIS_BASARISIZ",
      kullanici: kullanici ?? undefined,
      kullaniciAdi,
      ayrinti: { neden: kullanici ? "hatalı şifre" : "kullanıcı yok" },
    });
    return { hata: "Kullanıcı adı veya şifre hatalı.", degerler, zaman: Date.now() };
  }
  if (!kullanici.aktif) {
    await denetimKaydet({ islem: "GIRIS_BASARISIZ", kullanici, ayrinti: { neden: "pasif hesap" } });
    return { hata: "Hesabınız pasif durumda. Lütfen yöneticinizle görüşün.", degerler, zaman: Date.now() };
  }

  await girisSiniri.temizle(anahtar);
  if (kullanici.ikiAdimAktif) {
    // Şifre doğru; giriş ancak doğrulama kodu da girilince tamamlanır
    await oturumOlustur(kullanici.id, { ikiAdimBekliyor: true });
    const p = new URLSearchParams({ donus: guvenliDonus(veri.donus) });
    redirect(`/giris/dogrulama?${p}`);
  }
  await oturumOlustur(kullanici.id);
  await denetimKaydet({ islem: "GIRIS_BASARILI", kullanici });
  redirect(guvenliDonus(veri.donus));
}
