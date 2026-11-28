// Oturum geçerlilik kuralları (saf – test edilebilir)

export function bostaKalmaMs(): number {
  const dk = Number(process.env.OTURUM_BOSTA_DAKIKA ?? 120);
  return (Number.isFinite(dk) && dk > 0 ? dk : 120) * 60 * 1000;
}

/** Son erişimi bu kadar eskiyse güncelle (her istekte veritabanına yazmamak için) */
export const SON_ERISIM_GUNCELLEME_MS = 60 * 1000;

export type OturumDurumu = "gecerli" | "suresi_doldu" | "bosta_kaldi";

export function oturumDurumu(o: { bitis: Date; sonErisim: Date }, simdi: Date, bostaMs: number): OturumDurumu {
  if (o.bitis <= simdi) return "suresi_doldu";
  if (simdi.getTime() - o.sonErisim.getTime() > bostaMs) return "bosta_kaldi";
  return "gecerli";
}
