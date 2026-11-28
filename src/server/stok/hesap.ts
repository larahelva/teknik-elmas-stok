// Stok hareketinin saf hesabı – veritabanına dokunmaz, test edilebilir.
import { Prisma } from "@/generated/prisma/client";
import { sayiBicimle } from "@/lib/format";

type D = Prisma.Decimal;
export type SayiDegeri = string | number | Prisma.Decimal;
const Dec = (v: SayiDegeri) => new Prisma.Decimal(v);

export class StokHatasi extends Error {
  constructor(
    message: string,
    public kod: "MIKTAR_GECERSIZ" | "ONDALIK_YOK" | "YETERSIZ_STOK" | "URUN_YOK" | "URUN_PASIF" | "DEGISIKLIK_YOK",
  ) {
    super(message);
  }
}

export type HareketIstegi =
  | { tur: "GIRIS" | "CIKIS"; miktar: SayiDegeri }
  /** Sayım düzeltmesi: sayılan gerçek stok girilir, fark hesaplanır. */
  | { tur: "SAYIM_DUZELTME"; sayilanStok: SayiDegeri };

export type HareketHesabi = { miktar: D; oncekiStok: D; sonrakiStok: D };

export function hareketHesapla(oncekiStok: SayiDegeri, istek: HareketIstegi, ondalikIzinli: boolean): HareketHesabi {
  const onceki = Dec(oncekiStok);
  const ondalikKontrol = (d: D) => {
    if (!ondalikIzinli && !d.isInteger()) throw new StokHatasi("Bu ürünün birimi ondalık miktar kabul etmiyor.", "ONDALIK_YOK");
    if (d.decimalPlaces() > 3) throw new StokHatasi("En fazla 3 ondalık basamak girilebilir.", "MIKTAR_GECERSIZ");
  };

  if (istek.tur === "SAYIM_DUZELTME") {
    const sayilan = Dec(istek.sayilanStok);
    if (sayilan.isNegative()) throw new StokHatasi("Sayılan stok eksi olamaz.", "MIKTAR_GECERSIZ");
    ondalikKontrol(sayilan);
    const fark = sayilan.minus(onceki);
    if (fark.isZero()) throw new StokHatasi("Sayılan miktar mevcut stokla aynı; düzeltme gerekmiyor.", "DEGISIKLIK_YOK");
    return { miktar: fark, oncekiStok: onceki, sonrakiStok: sayilan };
  }

  const miktar = Dec(istek.miktar);
  if (!miktar.isFinite() || miktar.lte(0)) throw new StokHatasi("Miktar sıfırdan büyük olmalı.", "MIKTAR_GECERSIZ");
  ondalikKontrol(miktar);

  const sonraki = istek.tur === "GIRIS" ? onceki.plus(miktar) : onceki.minus(miktar);
  if (sonraki.isNegative()) {
    throw new StokHatasi(`Yetersiz stok. Mevcut: ${sayiBicimle(onceki)}, çıkılmak istenen: ${sayiBicimle(miktar)}.`, "YETERSIZ_STOK");
  }
  return { miktar, oncekiStok: onceki, sonrakiStok: sonraki };
}

/** Kritik stok: mevcut stok minimum seviyenin altında. */
export function kritikMi(mevcutStok: SayiDegeri, minStok: SayiDegeri): boolean {
  return Dec(mevcutStok).lt(Dec(minStok));
}
