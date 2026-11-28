import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { TeslimatFormu } from "../../TeslimatFormu";
import { teslimatFormVerisi } from "../../veri";

export const metadata: Metadata = { title: "Teslimatı düzenle" };

export default async function TeslimatDuzenleSayfasi({ params }: PageProps<"/teslimatlar/[id]/duzenle">) {
  await izinGerekli("teslimat.yonet");
  const { id } = await params;
  const v = await teslimatFormVerisi(id);
  if (!v) notFound();
  if (v.durumGercek === "TESLIM_EDILDI") redirect(`/teslimatlar/${id}`);
  const { durumGercek: _d, ...baslangic } = v;
  void _d;
  return (
    <>
      <SayfaBasligi baslik="Teslimatı düzenle" aciklama={v.musteriAdi} />
      <Kart className="max-w-3xl">
        <TeslimatFormu baslangic={baslangic} />
      </Kart>
    </>
  );
}
