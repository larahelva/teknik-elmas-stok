// Hatalı giriş / doğrulama kodu sınırlayıcı – saf kurallar ve bellek içi depo (testler için).
// Uygulama, veritabanında tutulan sürümü kullanır: src/server/girisSiniriDeposu.ts
export const PENCERE_MS = 15 * 60 * 1000;
export const MAKS_HATA = 5;
export const KILIT_MS = 5 * 60 * 1000;

export type Kayit = { hatalar: number[]; kilitBitis?: number | null };

export interface SinirDeposu {
  engelliMi(anahtar: string): Promise<boolean>;
  hataKaydet(anahtar: string): Promise<void>;
  temizle(anahtar: string): Promise<void>;
}

export function engelli(k: Kayit | undefined | null, simdi: number): boolean {
  return !!k?.kilitBitis && k.kilitBitis > simdi;
}

/** Yeni hatayı işler: son 15 dakikada 5 hata olursa 5 dakika kilitler */
export function hataUygula(k: Kayit | undefined | null, simdi: number): Kayit {
  const hatalar = (k?.hatalar ?? []).filter((t) => simdi - t < PENCERE_MS);
  hatalar.push(simdi);
  if (hatalar.length >= MAKS_HATA) return { hatalar: [], kilitBitis: simdi + KILIT_MS };
  return { hatalar, kilitBitis: k?.kilitBitis ?? null };
}

export class GirisSiniri implements SinirDeposu {
  private kayitlar = new Map<string, Kayit>();

  constructor(private simdi: () => number = Date.now) {}

  async engelliMi(anahtar: string) {
    return engelli(this.kayitlar.get(anahtar), this.simdi());
  }

  async hataKaydet(anahtar: string) {
    this.kayitlar.set(anahtar, hataUygula(this.kayitlar.get(anahtar), this.simdi()));
  }

  async temizle(anahtar: string) {
    this.kayitlar.delete(anahtar);
  }
}
