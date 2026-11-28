import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { urunFormSecenekleri } from "../../secenekler";
import { UrunFormu } from "../../UrunFormu";

export const metadata: Metadata = { title: "Ürünü düzenle" };

export default async function UrunDuzenleSayfasi({ params }: PageProps<"/urunler/[id]/duzenle">) {
  await izinGerekli("urun.duzenle");
  const { id } = await params;
  const [u, s] = await Promise.all([db.urun.findUnique({ where: { id } }), urunFormSecenekleri()]);
  if (!u) notFound();
  return (
    <>
      <SayfaBasligi baslik="Ürünü düzenle" aciklama={u.ad} />
      <Kart className="max-w-3xl">
        <UrunFormu
          {...s}
          urun={{
            id: u.id,
            urunNo: u.urunNo,
            barkod: u.barkod ?? "",
            ad: u.ad,
            aciklama: u.aciklama ?? "",
            kategoriId: u.kategoriId ?? "",
            birimId: u.birimId,
            minStok: u.minStok.toString(),
          }}
        />
      </Kart>
    </>
  );
}
