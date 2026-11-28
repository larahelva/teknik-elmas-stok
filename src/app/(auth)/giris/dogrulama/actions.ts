"use server";
import { redirect } from "next/navigation";
import { girisSiniri } from "@/server/girisSiniriDeposu";
import { bekleyenOturum, oturumOlustur, oturumuKapat } from "@/lib/auth/oturum";
import { formVerisi, type FormDurumu } from "@/lib/formDurumu";
import { guvenliDonus } from "@/lib/guvenliDonus";
import { dogrulamaKoduSemasi } from "@/lib/validasyon/ikiAdim";
import { denetimKaydet } from "@/server/denetim";
import { koduDogrulaVeTuket } from "@/server/ikiAdimServisi";

export async function koduDogrula(_onceki: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const oturum = await bekleyenOturum();
  if (!oturum) redirect("/giris");
  const kullanici = oturum.kullanici;
  const veri = formVerisi(fd);
  const s = dogrulamaKoduSemasi.safeParse(veri);
  if (!s.success) return { hata: "Doğrulama kodunu girin.", zaman: Date.now() };

  const anahtar = `iki-adim|${kullanici.id}`;
  if (await girisSiniri.engelliMi(anahtar)) {
    await oturumuKapat();
    await denetimKaydet({ islem: "GIRIS_ENGELLENDI", kullanici, ayrinti: { neden: "çok fazla hatalı doğrulama kodu" } });
    return { hata: "Çok fazla hatalı kod girildi. 5 dakika sonra yeniden giriş yapın.", zaman: Date.now() };
  }

  const sonuc = await koduDogrulaVeTuket(kullanici, s.data.kod);
  if (!sonuc) {
    await girisSiniri.hataKaydet(anahtar);
    await denetimKaydet({ islem: "IKI_ADIM_BASARISIZ", kullanici });
    return { hata: "Kod hatalı ya da süresi geçmiş. Uygulamadaki güncel kodu girin.", zaman: Date.now() };
  }

  await girisSiniri.temizle(anahtar);
  // Bekleyen oturum silinir, yerine yeni (tam) oturum açılır
  await oturumuKapat();
  await oturumOlustur(kullanici.id);
  if (sonuc === "kurtarma") await denetimKaydet({ islem: "KURTARMA_KODU_KULLANIMI", kullanici });
  await denetimKaydet({ islem: "GIRIS_BASARILI", kullanici, ayrinti: { ikiAdim: sonuc } });
  redirect(guvenliDonus(veri.donus));
}

export async function vazgec() {
  await oturumuKapat();
  redirect("/giris");
}
