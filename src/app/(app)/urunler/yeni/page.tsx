import type { Metadata } from "next";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { urunFormSecenekleri } from "../secenekler";
import { UrunFormu } from "../UrunFormu";

export const metadata: Metadata = { title: "Yeni ürün" };

export default async function YeniUrunSayfasi() {
  await izinGerekli("urun.ekle");
  const s = await urunFormSecenekleri();
  return (
    <>
      <SayfaBasligi baslik="Yeni ürün" />
      <Kart className="max-w-3xl">
        <UrunFormu {...s} />
      </Kart>
    </>
  );
}
