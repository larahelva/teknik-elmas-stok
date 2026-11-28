"use server";
import { girisSiniri } from "@/server/girisSiniriDeposu";
import { yoneticiIcinZorunlu } from "@/lib/auth/ikiAdim";
import { digerOturumlariSil, mevcutKullanici } from "@/lib/auth/oturum";
import { dogrulamaKoduSemasi } from "@/lib/validasyon/ikiAdim";
import { db } from "@/lib/db";
import { denetimKaydet } from "@/server/denetim";
import { ikiAdimKapat, koduDogrulaVeTuket, kurtarmaKodlariniYenile, kurulumBaslat, kurulumTamamla } from "@/server/ikiAdimServisi";

type Sonuc<T> = { hata: string } | ({ hata?: undefined } & T);

async function kullaniciGerekli() {
  const k = await mevcutKullanici();
  if (!k) throw new Error("Oturum yok");
  return k;
}

/** Kod denemeleri sınırlı: 5 hatalı denemeden sonra 5 dakika bekleme */
async function kodKontrol(kullaniciId: string, kod: unknown, tamam: (kod: string) => Promise<boolean>): Promise<string | null> {
  const s = dogrulamaKoduSemasi.safeParse({ kod });
  if (!s.success) return "Uygulamadaki 6 haneli kodu girin.";
  const anahtar = `iki-adim|${kullaniciId}`;
  if (await girisSiniri.engelliMi(anahtar)) return "Çok fazla hatalı kod girildi. 5 dakika sonra tekrar deneyin.";
  if (!(await tamam(s.data.kod))) {
    await girisSiniri.hataKaydet(anahtar);
    await denetimKaydet({ islem: "IKI_ADIM_BASARISIZ", kullanici: await db.kullanici.findUnique({ where: { id: kullaniciId } }) ?? undefined });
    return "Kod hatalı ya da süresi geçmiş. Uygulamadaki güncel kodu girin.";
  }
  await girisSiniri.temizle(anahtar);
  return null;
}

export async function kurulumuBaslat(): Promise<Sonuc<{ qrSvg: string; sirGosterim: string }>> {
  const k = await kullaniciGerekli();
  if (k.ikiAdimAktif) return { hata: "İki adımlı doğrulama zaten açık." };
  return kurulumBaslat(k.id);
}

export async function kurulumuTamamla(kod: string): Promise<Sonuc<{ kodlar: string[] }>> {
  const k = await kullaniciGerekli();
  const kutu: { kodlar?: string[] | null } = {};
  const hata = await kodKontrol(k.id, kod, async (c) => !!(kutu.kodlar = await kurulumTamamla(k.id, c)));
  const kodlar = kutu.kodlar;
  if (hata || !kodlar) return { hata: hata ?? "Kurulum tamamlanamadı." };
  await digerOturumlariSil(k.id);
  await denetimKaydet({ islem: "IKI_ADIM_ACMA", kullanici: await db.kullanici.findUniqueOrThrow({ where: { id: k.id } }) });
  return { kodlar };
}

async function aktifKullaniciKodla(kod: string) {
  const k = await kullaniciGerekli();
  const tam = await db.kullanici.findUniqueOrThrow({ where: { id: k.id } });
  if (!tam.ikiAdimAktif) return { hata: "İki adımlı doğrulama açık değil." } as const;
  // Ayar değişikliklerinde yalnızca uygulamadaki kod kabul edilir (kurtarma kodu değil)
  const hata = await kodKontrol(k.id, kod, async (c) => (await koduDogrulaVeTuket(tam, c, false)) !== null);
  return hata ? ({ hata } as const) : ({ k, tam } as const);
}

export async function kurtarmaKodlariYenile(kod: string): Promise<Sonuc<{ kodlar: string[] }>> {
  const r = await aktifKullaniciKodla(kod);
  if ("hata" in r) return { hata: r.hata! };
  return { kodlar: await kurtarmaKodlariniYenile(r.k.id) };
}

export async function ikiAdimiKapat(kod: string): Promise<Sonuc<{ tamam: true }>> {
  const k = await kullaniciGerekli();
  if (k.rol === "YONETICI" && yoneticiIcinZorunlu()) return { hata: "Yönetici hesaplarında iki adımlı doğrulama kapatılamaz." };
  const r = await aktifKullaniciKodla(kod);
  if ("hata" in r) return { hata: r.hata! };
  await ikiAdimKapat(r.k.id);
  await denetimKaydet({ islem: "IKI_ADIM_KAPATMA", kullanici: r.tam });
  return { tamam: true };
}
