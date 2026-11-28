import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { SeciliUrun, SonHareket } from "./tipler";

export const URUN_SECIMI = {
  id: true,
  urunNo: true,
  barkod: true,
  ad: true,
  mevcutStok: true,
  minStok: true,
  birim: { select: { ad: true, kisaltma: true, ondalikIzinli: true } },
} satisfies Prisma.UrunSelect;

type UrunSatiri = Prisma.UrunGetPayload<{ select: typeof URUN_SECIMI }>;

export function seciliUrunYap(u: UrunSatiri): SeciliUrun {
  return {
    id: u.id,
    urunNo: u.urunNo,
    barkod: u.barkod,
    ad: u.ad,
    mevcutStok: u.mevcutStok.toString(),
    minStok: u.minStok.toString(),
    birimAd: u.birim.ad,
    birimKisaltma: u.birim.kisaltma,
    ondalikIzinli: u.birim.ondalikIzinli,
  };
}

export const HAREKET_SECIMI = {
  id: true,
  tur: true,
  miktar: true,
  oncekiStok: true,
  sonrakiStok: true,
  aciklama: true,
  tarih: true,
  urun: { select: { ad: true, urunNo: true, birim: { select: { kisaltma: true } } } },
} satisfies Prisma.StokHareketiSelect;

type HareketSatiri = Prisma.StokHareketiGetPayload<{ select: typeof HAREKET_SECIMI }>;

export function sonHareketYap(h: HareketSatiri): SonHareket {
  return {
    id: h.id,
    tur: h.tur,
    miktar: h.miktar.toString(),
    oncekiStok: h.oncekiStok.toString(),
    sonrakiStok: h.sonrakiStok.toString(),
    urunAd: h.urun.ad,
    urunNo: h.urun.urunNo,
    birimKisaltma: h.urun.birim.kisaltma,
    aciklama: h.aciklama,
    tarih: h.tarih.toISOString(),
  };
}
