import { hash, verify } from "@node-rs/argon2";

// OWASP önerisine yakın argon2id parametreleri
const AYARLAR = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function sifreHashle(sifre: string): Promise<string> {
  return hash(sifre, AYARLAR);
}

export async function sifreDogrula(hashDegeri: string, sifre: string): Promise<boolean> {
  try {
    return await verify(hashDegeri, sifre);
  } catch {
    return false;
  }
}

// Kullanıcı bulunamadığında da aynı süreyi harcamak için (kullanıcı adı tahminini zorlaştırır)
let sahteHash: Promise<string> | undefined;
export function sahteDogrulama(sifre: string): Promise<boolean> {
  sahteHash ??= sifreHashle("teknik-elmas-sahte-sifre");
  return sahteHash.then((h) => sifreDogrula(h, sifre)).then(() => false);
}
