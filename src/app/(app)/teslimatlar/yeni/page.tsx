import type { Metadata } from "next";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { TeslimatFormu } from "../TeslimatFormu";

export const metadata: Metadata = { title: "Yeni teslimat" };

export default async function YeniTeslimatSayfasi({ searchParams }: PageProps<"/teslimatlar/yeni">) {
  await izinGerekli("teslimat.yonet");
  const { tarih } = await searchParams;
  const gun = typeof tarih === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tarih) ? tarih : istanbulBugun();
  return (
    <>
      <SayfaBasligi baslik="Yeni teslimat" />
      <Kart className="max-w-3xl">
        <TeslimatFormu baslangic={{ musteriAdi: "", teslimTarihi: gun, durum: "PLANLANDI", not: "", kalemler: [] }} />
      </Kart>
    </>
  );
}
