"use client";
import Form from "next/form";
import { useRef } from "react";
import { girdiSinifi } from "@/components/ui/Alan";
import { dugmeSinifi } from "@/components/ui/Dugme";

type Props = {
  q?: string;
  kategoriId?: string;
  durum: string;
  kategoriler: { id: string; ad: string }[];
};

export function UrunFiltresi({ q, kategoriId, durum, kategoriler }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const gonder = () => ref.current?.requestSubmit();
  return (
    <Form ref={ref} action="/urunler" className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_12rem_11rem_auto]" role="search">
      <label className="sr-only" htmlFor="ara">
        Ara
      </label>
      <input
        id="ara"
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Ad, ürün no veya barkod ara…"
        className={`${girdiSinifi} col-span-2 sm:col-span-1`}
        autoComplete="off"
        enterKeyHint="search"
      />
      <label className="sr-only" htmlFor="kategori">
        Kategori
      </label>
      <select id="kategori" name="kategori" defaultValue={kategoriId ?? ""} onChange={gonder} className={girdiSinifi}>
        <option value="">Tüm kategoriler</option>
        {kategoriler.map((k) => (
          <option key={k.id} value={k.id}>
            {k.ad}
          </option>
        ))}
        <option value="yok">Kategorisiz</option>
      </select>
      <label className="sr-only" htmlFor="durum">
        Durum
      </label>
      <select id="durum" name="durum" defaultValue={durum} onChange={gonder} className={girdiSinifi}>
        <option value="aktif">Aktif ürünler</option>
        <option value="kritik">Kritik stoktakiler</option>
        <option value="pasif">Pasif ürünler</option>
        <option value="tumu">Tümü</option>
      </select>
      <button type="submit" className={dugmeSinifi("ikincil", "normal", "hidden sm:inline-flex")}>
        Ara
      </button>
    </Form>
  );
}
