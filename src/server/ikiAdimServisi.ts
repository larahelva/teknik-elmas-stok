import "server-only";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import {
  kurtarmaKodlariUret,
  kurtarmaKoduOzeti,
  otpauthAdresi,
  sirCoz,
  sirSifrele,
  totpDogrula,
  yeniSir,
} from "@/lib/auth/ikiAdim";

type KodSahibi = { id: string; ikiAdimSir: string | null; ikiAdimSonAdim: number | null; kurtarmaKodlari: string[] };

/**
 * Doğrulama kodunu (6 haneli) veya kurtarma kodunu kontrol eder ve kullanılmış sayar.
 * Aynı kod iki kez kabul edilmez (eşzamanlı isteklerde de: koşullu güncelleme).
 */
export async function koduDogrulaVeTuket(k: KodSahibi, kod: string, kurtarmaKabul = true): Promise<"totp" | "kurtarma" | null> {
  const temiz = kod.trim();
  if (/^\d[\d\s]*$/.test(temiz)) {
    if (!k.ikiAdimSir) return null;
    const adim = totpDogrula(sirCoz(k.ikiAdimSir), temiz, Date.now(), k.ikiAdimSonAdim);
    if (adim === null) return null;
    const g = await db.kullanici.updateMany({
      where: { id: k.id, OR: [{ ikiAdimSonAdim: null }, { ikiAdimSonAdim: { lt: adim } }] },
      data: { ikiAdimSonAdim: adim },
    });
    return g.count === 1 ? "totp" : null;
  }
  if (!kurtarmaKabul) return null;
  const ozet = kurtarmaKoduOzeti(temiz);
  if (!k.kurtarmaKodlari.includes(ozet)) return null;
  // Kod listeden çıkarılır; aynı anda iki istek gelirse yalnızca biri başarılı olur
  const sonuc = await db.$executeRaw`
    UPDATE "kullanici" SET "kurtarmaKodlari" = array_remove("kurtarmaKodlari", ${ozet})
    WHERE "id" = ${k.id} AND ${ozet} = ANY("kurtarmaKodlari")`;
  return sonuc === 1 ? "kurtarma" : null;
}

/** Kurulumu başlatır: yeni gizli anahtar üretir (henüz etkin değil) ve QR kodunu döndürür */
export async function kurulumBaslat(kullaniciId: string) {
  const k = await db.kullanici.findUniqueOrThrow({ where: { id: kullaniciId } });
  if (k.ikiAdimAktif) throw new Error("İki adımlı doğrulama zaten açık.");
  const sir = yeniSir();
  await db.kullanici.update({ where: { id: kullaniciId }, data: { ikiAdimSir: sirSifrele(sir), ikiAdimSonAdim: null } });
  const adres = otpauthAdresi(sir, k.kullaniciAdi);
  const qrSvg = await QRCode.toString(adres, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  // Elle girmek için 4'erli gruplar
  return { qrSvg, sirGosterim: sir.match(/.{1,4}/g)!.join(" ") };
}

/** İlk kodu doğrular, doğrulamayı açar ve kurtarma kodlarını (yalnızca bir kez) döndürür */
export async function kurulumTamamla(kullaniciId: string, kod: string): Promise<string[] | null> {
  const k = await db.kullanici.findUniqueOrThrow({ where: { id: kullaniciId } });
  if (k.ikiAdimAktif || !k.ikiAdimSir) return null;
  const sonuc = await koduDogrulaVeTuket(k, kod, false);
  if (!sonuc) return null;
  const kodlar = kurtarmaKodlariUret();
  await db.kullanici.update({
    where: { id: kullaniciId },
    data: { ikiAdimAktif: true, kurtarmaKodlari: kodlar.map(kurtarmaKoduOzeti) },
  });
  return kodlar;
}

export async function kurtarmaKodlariniYenile(kullaniciId: string): Promise<string[]> {
  const kodlar = kurtarmaKodlariUret();
  await db.kullanici.update({ where: { id: kullaniciId }, data: { kurtarmaKodlari: kodlar.map(kurtarmaKoduOzeti) } });
  return kodlar;
}

/** Doğrulamayı kapatır (kendi isteğiyle ya da yönetici sıfırlamasıyla) */
export async function ikiAdimKapat(kullaniciId: string) {
  await db.kullanici.update({
    where: { id: kullaniciId },
    data: { ikiAdimAktif: false, ikiAdimSir: null, ikiAdimSonAdim: null, kurtarmaKodlari: [] },
  });
}
