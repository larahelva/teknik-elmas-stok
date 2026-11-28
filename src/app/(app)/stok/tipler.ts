// İstemci ve sunucu arasında taşınan düz (serileştirilebilir) veri tipleri
export type SeciliUrun = {
  id: string;
  urunNo: string;
  barkod: string | null;
  ad: string;
  mevcutStok: string;
  minStok: string;
  birimAd: string;
  birimKisaltma: string;
  ondalikIzinli: boolean;
};

export type SonHareket = {
  id: string;
  tur: "GIRIS" | "CIKIS" | "SAYIM_DUZELTME";
  miktar: string;
  oncekiStok: string;
  sonrakiStok: string;
  urunAd: string;
  urunNo: string;
  birimKisaltma: string;
  aciklama: string | null;
  tarih: string;
};

export type HareketSonucu = { ok: true; hareket: SonHareket; urun: SeciliUrun } | { ok: false; hata: string; alan?: string };
