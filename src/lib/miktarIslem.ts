import { miktarCoz } from "./miktar";

/** Miktar metnine adım ekler/çıkarır (kayan nokta hatası olmadan, 3 ondalık). */
export function miktarAdim(metin: string, adim: number): string {
  const r = miktarCoz(metin);
  const mevcut = r.ok ? Number(r.deger) : 0;
  const yeni = Math.max(0, Math.round((mevcut + adim) * 1000) / 1000);
  return sayiyiMetneCevir(yeni);
}

/** 2.5 → "2,5" (girdi alanında Türkçe gösterim) */
export function sayiyiMetneCevir(n: number): string {
  return String(n).replace(".", ",");
}

/** Önizleme için yeni stok: hesaplanamıyorsa null */
export function onizlemeStok(mevcut: string, miktarMetni: string, tur: "GIRIS" | "CIKIS" | "SAYIM_DUZELTME"): number | null {
  const r = miktarCoz(miktarMetni);
  if (!r.ok) return null;
  const m = Number(r.deger);
  const s = Number(mevcut);
  const sonuc = tur === "GIRIS" ? s + m : tur === "CIKIS" ? s - m : m;
  return Math.round(sonuc * 1000) / 1000;
}
