import type { Metadata } from "next";
import Link from "next/link";
import { Bildirim } from "@/components/ui/Bildirim";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { TESLIMAT_DURUM_ADLARI, type TeslimatDurumuAdi } from "@/lib/etiketler";
import { DURUM_RENK } from "@/lib/teslimatRenk";
import { Takvim } from "./Takvim";

export const metadata: Metadata = { title: "Teslimat takvimi" };

export default async function TeslimatlarSayfasi({ searchParams }: PageProps<"/teslimatlar">) {
  const ben = await izinGerekli("teslimat.goruntule");
  const { silindi } = await searchParams;
  const yonetebilir = izinVarMi(ben, "teslimat.yonet");

  return (
    <>
      <SayfaBasligi
        baslik="Teslimat takvimi"
        aciklama={yonetebilir ? "Bir teslimata tıklayarak ayrıntısını açın; boş bir güne tıklayarak o güne teslimat ekleyin." : "Bir teslimata tıklayarak ayrıntısını açın."}
        sag={
          yonetebilir && (
            <Link href="/teslimatlar/yeni" className={dugmeSinifi("birincil")}>
              + Yeni teslimat
            </Link>
          )
        }
      />
      {silindi && (
        <div className="mb-4">
          <Bildirim durum={{ basarili: "Teslimat silindi." }} />
        </div>
      )}
      <Kart>
        <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Renk açıklaması">
          {(Object.keys(TESLIMAT_DURUM_ADLARI) as TeslimatDurumuAdi[]).map((d) => (
            <li key={d} className="flex items-center gap-1.5">
              <span className="size-3.5 rounded-sm border-2" style={{ background: DURUM_RENK[d].zemin, borderColor: DURUM_RENK[d].kenar }} />
              {TESLIMAT_DURUM_ADLARI[d]}
            </li>
          ))}
          <li className="flex items-center gap-1.5 font-semibold text-red-700">
            <span className="size-3.5 rounded-sm border-2 border-red-600 bg-red-100" />⚠ Stok yetmiyor
          </li>
        </ul>
        <Takvim yeniEklenebilir={yonetebilir} />
      </Kart>
    </>
  );
}
