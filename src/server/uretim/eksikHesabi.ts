// Eksik ürün / üretim ihtiyacı hesabı (saf – veritabanına dokunmaz, test edilebilir).
//
// Açık teslimatlar teslim tarihine göre sıralanır (aynı gün içinde önce oluşturulan önce).
// Her ürün için sanal stok mevcut stoktan başlar; her teslimatın kalemleri sırayla bu sanal
// stoktan düşülür. Stoğun yetmediği yerde o teslimat/kalem için eksik miktar kaydedilir.
// Kayan nokta hatası olmasın diye miktarlar binde birlik tam sayılarla hesaplanır (3 ondalık).

const OLCEK = 1000;
const tamsayi = (n: number | string) => Math.round(Number(n) * OLCEK);
const ondalik = (n: number) => n / OLCEK;

export type EksikTeslimatGirdisi = {
  id: string;
  /** Saatsiz gün: "YYYY-MM-DD" */
  teslimTarihi: string;
  olusturulma: Date;
  kalemler: { urunId: string; miktar: number | string }[];
};

export type KalemSonucu = { urunId: string; ihtiyac: number; karsilanan: number; eksik: number };
export type TeslimatSonucu = { id: string; teslimTarihi: string; kalemler: KalemSonucu[]; eksikVar: boolean };
export type UrunIhtiyaci = {
  urunId: string;
  toplamIhtiyac: number;
  mevcutStok: number;
  eksik: number;
  ilkIhtiyacTarihi: string;
  /** Stoğun ilk kez yetmediği teslimat tarihi */
  ilkEksikTarihi: string | null;
  teslimatSayisi: number;
};

export type EksikHesabiSonucu = {
  teslimatlar: Map<string, TeslimatSonucu>;
  urunler: UrunIhtiyaci[];
};

export function teslimatSirasi(a: EksikTeslimatGirdisi, b: EksikTeslimatGirdisi): number {
  return a.teslimTarihi.localeCompare(b.teslimTarihi) || a.olusturulma.getTime() - b.olusturulma.getTime() || a.id.localeCompare(b.id);
}

export function eksikHesapla(stoklar: Map<string, number | string>, teslimatlar: EksikTeslimatGirdisi[]): EksikHesabiSonucu {
  const kalanStok = new Map<string, number>();
  const baslangicStok = new Map<string, number>();
  for (const [id, s] of stoklar) {
    const v = Math.max(0, tamsayi(s));
    kalanStok.set(id, v);
    baslangicStok.set(id, v);
  }

  const urunler = new Map<string, { ihtiyac: number; eksik: number; ilk: string; ilkEksik: string | null; teslimatlar: Set<string> }>();
  const sonuc = new Map<string, TeslimatSonucu>();

  for (const t of [...teslimatlar].sort(teslimatSirasi)) {
    // Aynı ürün bir teslimatta iki kez geçerse birleştir
    const birlesik = new Map<string, number>();
    for (const k of t.kalemler) birlesik.set(k.urunId, (birlesik.get(k.urunId) ?? 0) + tamsayi(k.miktar));

    const kalemler: KalemSonucu[] = [];
    for (const [urunId, ihtiyac] of birlesik) {
      if (ihtiyac <= 0) continue;
      const elde = kalanStok.get(urunId) ?? 0;
      const karsilanan = Math.min(elde, ihtiyac);
      const eksik = ihtiyac - karsilanan;
      kalanStok.set(urunId, elde - karsilanan);
      kalemler.push({ urunId, ihtiyac: ondalik(ihtiyac), karsilanan: ondalik(karsilanan), eksik: ondalik(eksik) });

      const u = urunler.get(urunId) ?? { ihtiyac: 0, eksik: 0, ilk: t.teslimTarihi, ilkEksik: null, teslimatlar: new Set<string>() };
      u.ihtiyac += ihtiyac;
      u.eksik += eksik;
      u.teslimatlar.add(t.id);
      if (eksik > 0 && !u.ilkEksik) u.ilkEksik = t.teslimTarihi;
      urunler.set(urunId, u);
    }
    sonuc.set(t.id, { id: t.id, teslimTarihi: t.teslimTarihi, kalemler, eksikVar: kalemler.some((k) => k.eksik > 0) });
  }

  return {
    teslimatlar: sonuc,
    urunler: [...urunler.entries()].map(([urunId, u]) => ({
      urunId,
      toplamIhtiyac: ondalik(u.ihtiyac),
      mevcutStok: ondalik(baslangicStok.get(urunId) ?? 0),
      eksik: ondalik(u.eksik),
      ilkIhtiyacTarihi: u.ilk,
      ilkEksikTarihi: u.ilkEksik,
      teslimatSayisi: u.teslimatlar.size,
    })),
  };
}

// ---------------------------------------------------------------------------
// Tarih aralığına göre üretim ihtiyacı özeti
// Hesap, aralık bitişine kadarki TÜM açık teslimatlarla yapılmalıdır (aralıktan önceki /
// gecikmiş teslimatlar stoğu önce tüketir). Bu işlev sonuçtan yalnızca aralıktakileri özetler.

export type UretimSatiri = {
  urunId: string;
  /** Aralıktaki teslimatların toplam ihtiyacı */
  ihtiyac: number;
  mevcutStok: number;
  /** Aralıktan önceki açık teslimatlara ayrılan stok */
  oncekiAyrilan: number;
  /** Teslimatlar için eksik kalan */
  eksik: number;
  /** Minimum stok seviyesine tamamlamak için gereken (seçenek açıksa) */
  minIcinGereken: number;
  /** Üretilmesi gereken toplam = eksik + minIcinGereken */
  uretilecek: number;
  ilkIhtiyacTarihi: string | null;
  ilkEksikTarihi: string | null;
  teslimatSayisi: number;
};

const yuvarla = (n: number) => Math.round(n * OLCEK) / OLCEK;

export function araliktakiIhtiyac(
  hesap: EksikHesabiSonucu,
  stoklar: Map<string, { mevcutStok: number; minStok: number }>,
  secenek: { baslangic?: string; bitis: string; minStokDahil: boolean },
): { satirlar: UretimSatiri[]; teslimatlar: TeslimatSonucu[] } {
  const araliktaMi = (g: string) => (!secenek.baslangic || g >= secenek.baslangic) && g <= secenek.bitis;
  const teslimatlar = [...hesap.teslimatlar.values()].filter((t) => araliktaMi(t.teslimTarihi)).sort((a, b) => a.teslimTarihi.localeCompare(b.teslimTarihi));

  const ozet = new Map<string, { ihtiyac: number; eksik: number; onceki: number; ilk: string | null; ilkEksik: string | null; sayi: number }>();
  const al = (id: string) => {
    let o = ozet.get(id);
    if (!o) ozet.set(id, (o = { ihtiyac: 0, eksik: 0, onceki: 0, ilk: null, ilkEksik: null, sayi: 0 }));
    return o;
  };

  for (const t of hesap.teslimatlar.values()) {
    const aralikta = araliktaMi(t.teslimTarihi);
    const once = secenek.baslangic && t.teslimTarihi < secenek.baslangic;
    for (const k of t.kalemler) {
      const o = al(k.urunId);
      if (aralikta) {
        o.ihtiyac += tamsayi(k.ihtiyac);
        o.eksik += tamsayi(k.eksik);
        o.sayi += 1;
        if (!o.ilk || t.teslimTarihi < o.ilk) o.ilk = t.teslimTarihi;
        if (k.eksik > 0 && (!o.ilkEksik || t.teslimTarihi < o.ilkEksik)) o.ilkEksik = t.teslimTarihi;
      } else if (once) {
        o.onceki += tamsayi(k.karsilanan);
      }
    }
  }

  // Minimum stok seçeneği: teslimatı olmayan ama minimumun altındaki ürünler de listeye girer
  if (secenek.minStokDahil) for (const id of stoklar.keys()) al(id);

  const satirlar: UretimSatiri[] = [];
  for (const [urunId, o] of ozet) {
    const s = stoklar.get(urunId) ?? { mevcutStok: 0, minStok: 0 };
    const mevcut = Math.max(0, tamsayi(s.mevcutStok));
    // Aralık sonunda kalacak stok: aralık başındaki kullanılabilir stoktan karşılanan ihtiyaç düşülür
    const kalan = Math.max(0, mevcut - o.onceki - (o.ihtiyac - o.eksik));
    const minIcin = secenek.minStokDahil ? Math.max(0, tamsayi(s.minStok) - kalan) : 0;
    if (o.ihtiyac === 0 && minIcin === 0) continue;
    satirlar.push({
      urunId,
      ihtiyac: ondalik(o.ihtiyac),
      mevcutStok: ondalik(mevcut),
      oncekiAyrilan: ondalik(o.onceki),
      eksik: ondalik(o.eksik),
      minIcinGereken: ondalik(minIcin),
      uretilecek: yuvarla(ondalik(o.eksik + minIcin)),
      ilkIhtiyacTarihi: o.ilk,
      ilkEksikTarihi: o.ilkEksik,
      teslimatSayisi: o.sayi,
    });
  }

  // Önce üretilmesi gerekenler (en erken eksik tarihine göre), sonra diğerleri
  satirlar.sort(
    (a, b) =>
      Number(b.uretilecek > 0) - Number(a.uretilecek > 0) ||
      (a.ilkEksikTarihi ?? "9999").localeCompare(b.ilkEksikTarihi ?? "9999") ||
      b.uretilecek - a.uretilecek ||
      (a.ilkIhtiyacTarihi ?? "9999").localeCompare(b.ilkIhtiyacTarihi ?? "9999"),
  );
  return { satirlar, teslimatlar };
}
