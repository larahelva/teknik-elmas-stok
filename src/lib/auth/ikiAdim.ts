// İki adımlı doğrulama (TOTP, RFC 6238) – saf fonksiyonlar, test edilebilir.
// Google Authenticator, Microsoft Authenticator vb. uygulamalarla uyumludur:
// HMAC-SHA1, 6 hane, 30 saniye.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt } from "node:crypto";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const ADIM_SN = 30;
const HANE = 6;
/** Saat farkı toleransı: önceki/sonraki 30 sn'lik adım da kabul edilir */
const TOLERANS = 1;

export const UYGULAMA_ADI = "Teknik Elmas Stok";

export function base32Kodla(buf: Buffer): string {
  let bitler = 0;
  let deger = 0;
  let cikti = "";
  for (const bayt of buf) {
    deger = (deger << 8) | bayt;
    bitler += 8;
    while (bitler >= 5) {
      cikti += BASE32[(deger >>> (bitler - 5)) & 31];
      bitler -= 5;
    }
  }
  if (bitler > 0) cikti += BASE32[(deger << (5 - bitler)) & 31];
  return cikti;
}

export function base32Coz(metin: string): Buffer {
  const temiz = metin.toUpperCase().replace(/[\s=-]/g, "");
  let bitler = 0;
  let deger = 0;
  const baytlar: number[] = [];
  for (const ch of temiz) {
    const i = BASE32.indexOf(ch);
    if (i < 0) throw new Error("Geçersiz base32");
    deger = (deger << 5) | i;
    bitler += 5;
    if (bitler >= 8) {
      baytlar.push((deger >>> (bitler - 8)) & 255);
      bitler -= 8;
    }
  }
  return Buffer.from(baytlar);
}

/** Yeni gizli anahtar (160 bit, base32) */
export function yeniSir(): string {
  return base32Kodla(randomBytes(20));
}

export function zamanAdimi(ms: number): number {
  return Math.floor(ms / 1000 / ADIM_SN);
}

export function totpKodu(sir: string, adim: number): string {
  const sayac = Buffer.alloc(8);
  sayac.writeBigUInt64BE(BigInt(adim));
  const hmac = createHmac("sha1", base32Coz(sir)).update(sayac).digest();
  const ofset = hmac[hmac.length - 1] & 0x0f;
  const sayi = (hmac.readUInt32BE(ofset) & 0x7fffffff) % 10 ** HANE;
  return sayi.toString().padStart(HANE, "0");
}

/**
 * Kodu doğrular. Geçerliyse kabul edilen adımı döndürür (tekrar kullanımı engellemek
 * için saklanmalı); geçersizse veya daha önce kullanılmış bir adımsa null.
 */
export function totpDogrula(sir: string, kod: string, simdiMs: number, sonAdim?: number | null): number | null {
  const temiz = kod.replace(/\s/g, "");
  if (!/^\d{6}$/.test(temiz)) return null;
  const merkez = zamanAdimi(simdiMs);
  for (let d = -TOLERANS; d <= TOLERANS; d++) {
    const adim = merkez + d;
    if (sonAdim != null && adim <= sonAdim) continue;
    if (sabitZamanliEsit(totpKodu(sir, adim), temiz)) return adim;
  }
  return null;
}

function sabitZamanliEsit(a: string, b: string) {
  if (a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return fark === 0;
}

export function otpauthAdresi(sir: string, kullaniciAdi: string): string {
  const etiket = encodeURIComponent(`${UYGULAMA_ADI}:${kullaniciAdi}`);
  const p = new URLSearchParams({ secret: sir, issuer: UYGULAMA_ADI, algorithm: "SHA1", digits: String(HANE), period: String(ADIM_SN) });
  return `otpauth://totp/${etiket}?${p.toString().replace(/\+/g, "%20")}`;
}

// ---- Kurtarma kodları ----
// Karışabilecek karakterler (0/O, 1/I/L) kullanılmaz
const KURTARMA_HARFLERI = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function kurtarmaKodlariUret(adet = 10): string[] {
  return Array.from({ length: adet }, () => {
    let k = "";
    for (let i = 0; i < 8; i++) k += KURTARMA_HARFLERI[randomInt(KURTARMA_HARFLERI.length)];
    return `${k.slice(0, 4)}-${k.slice(4)}`;
  });
}

export function kurtarmaKoduNormalize(kod: string): string {
  return kod.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function kurtarmaKoduOzeti(kod: string): string {
  return createHash("sha256").update(kurtarmaKoduNormalize(kod)).digest("hex");
}

// ---- Gizli anahtarın veritabanında şifrelenmesi (AES-256-GCM) ----

function anahtar(): Buffer {
  const hex = process.env.GIZLI_ANAHTAR ?? "";
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error("GIZLI_ANAHTAR tanımlı değil ya da geçersiz (64 haneli hex olmalı: openssl rand -hex 32)");
  }
  return Buffer.from(hex, "hex");
}

export function sirSifrele(sir: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", anahtar(), iv);
  const veri = Buffer.concat([c.update(sir, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), veri.toString("base64url")].join(".");
}

export function sirCoz(sifreli: string): string {
  const [surum, iv, etiket, veri] = sifreli.split(".");
  if (surum !== "v1" || !iv || !etiket || !veri) throw new Error("Geçersiz şifreli anahtar");
  const d = createDecipheriv("aes-256-gcm", anahtar(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(etiket, "base64url"));
  return Buffer.concat([d.update(Buffer.from(veri, "base64url")), d.final()]).toString("utf8");
}

/** Yöneticiler için iki adımlı doğrulama zorunlu mu? (canlıda varsayılan: evet) */
export function yoneticiIcinZorunlu(): boolean {
  const d = process.env.IKI_ADIM_YONETICI_ZORUNLU;
  if (d) return d.toLowerCase() === "evet";
  return process.env.NODE_ENV === "production";
}
