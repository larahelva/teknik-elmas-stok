import type { Metadata } from "next";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { BirimSatiri, KategoriSatiri, YeniBirimFormu, YeniKategoriFormu } from "./formlar";

export const metadata: Metadata = { title: "Tanımlar" };

export default async function TanimlarSayfasi() {
  await izinGerekli("tanim.yonet");
  const [kategoriler, birimler] = await Promise.all([
    db.kategori.findMany({ orderBy: { ad: "asc" }, include: { _count: { select: { urunler: true } } } }),
    db.birim.findMany({ orderBy: { ad: "asc" }, include: { _count: { select: { urunler: true } } } }),
  ]);

  return (
    <>
      <SayfaBasligi baslik="Tanımlar" aciklama="Ürünlerde kullanılan kategoriler ve birimler." />
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Kart baslik="Kategoriler" aciklama="Ürün listesinde filtrelemek için kullanılır.">
          <YeniKategoriFormu />
          <ul className="mt-4 divide-y divide-slate-200">
            {kategoriler.map((k) => (
              <KategoriSatiri key={k.id} kategori={{ id: k.id, ad: k.ad, urunSayisi: k._count.urunler }} />
            ))}
            {kategoriler.length === 0 && <li className="py-3 text-sm text-slate-500">Henüz kategori yok.</li>}
          </ul>
        </Kart>
        <Kart baslik="Birimler" aciklama="Ondalık izni olmayan birimlerde (adet gibi) yalnızca tam sayı girilebilir.">
          <YeniBirimFormu />
          <ul className="mt-4 divide-y divide-slate-200">
            {birimler.map((b) => (
              <BirimSatiri key={b.id} birim={{ id: b.id, ad: b.ad, kisaltma: b.kisaltma, ondalikIzinli: b.ondalikIzinli, urunSayisi: b._count.urunler }} />
            ))}
          </ul>
        </Kart>
      </div>
    </>
  );
}
