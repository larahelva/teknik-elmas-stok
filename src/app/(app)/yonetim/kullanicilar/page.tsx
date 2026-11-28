import type { Metadata } from "next";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { tarihBicimle } from "@/lib/format";
import { KullaniciSatiri, YeniKullaniciFormu } from "./formlar";

export const metadata: Metadata = { title: "Kullanıcılar" };

export default async function KullanicilarSayfasi() {
  const ben = await izinGerekli("kullanici.yonet");
  const kullanicilar = await db.kullanici.findMany({
    orderBy: [{ aktif: "desc" }, { adSoyad: "asc" }],
    select: { id: true, kullaniciAdi: true, adSoyad: true, rol: true, aktif: true, olusturulma: true, ozelIzinlerAktif: true, ozelIzinler: true, ikiAdimAktif: true },
  });

  return (
    <>
      <SayfaBasligi baslik="Kullanıcılar" aciklama="Kullanıcı ekleyin, rollerini değiştirin, pasife alın veya şifrelerini sıfırlayın." />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <Kart baslik={`Kayıtlı kullanıcılar (${kullanicilar.length})`}>
          <ul className="divide-y divide-slate-200">
            {kullanicilar.map((k) => (
              <KullaniciSatiri
                key={k.id}
                kullanici={{ ...k, olusturulma: tarihBicimle(k.olusturulma) }}
                benMiyim={k.id === ben.id}
              />
            ))}
          </ul>
        </Kart>
        <Kart baslik="Yeni kullanıcı" className="lg:sticky lg:top-8">
          <YeniKullaniciFormu />
        </Kart>
      </div>
    </>
  );
}
