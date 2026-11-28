export const HAREKET_TURU_ADLARI = {
  GIRIS: "Giriş",
  CIKIS: "Çıkış",
  SAYIM_DUZELTME: "Sayım düzeltmesi",
} as const;

export type HareketTuruAdi = keyof typeof HAREKET_TURU_ADLARI;

export const TESLIMAT_DURUM_ADLARI = {
  PLANLANDI: "Planlandı",
  HAZIRLANIYOR: "Hazırlanıyor",
  TESLIM_EDILDI: "Teslim edildi",
  IPTAL: "İptal",
} as const;

export type TeslimatDurumuAdi = keyof typeof TESLIMAT_DURUM_ADLARI;

/** Stoktan düşülecek (henüz teslim edilmemiş, iptal olmayan) teslimatlar */
export const ACIK_TESLIMAT_DURUMLARI: TeslimatDurumuAdi[] = ["PLANLANDI", "HAZIRLANIYOR"];
