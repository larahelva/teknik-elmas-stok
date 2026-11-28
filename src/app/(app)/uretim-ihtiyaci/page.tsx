import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { girdiSinifi } from "@/components/ui/Alan";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { izinGerekli } from "@/lib/auth/oturum";
import { TESLIMAT_DURUM_ADLARI } from "@/lib/etiketler";
import { gunBicimle, sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import { uretimFiltresiCoz, uretimIhtiyaci, uretimParametreleri } from "@/server/uretim/uretimServisi";
import logo from "../../../../public/marka/teknik-elmas-logo.png";
import { YazdirDugmesi } from "./YazdirDugmesi";

export const metadata: Metadata = { title: "Üretim ihtiyacı" };

const g = (s: string | null) => (s ? gunBicimle(`${s}T00:00:00Z`) : "—");

export default async function UretimIhtiyaciSayfasi({ searchParams }: PageProps<"/uretim-ihtiyaci">) {
  await izinGerekli("uretim.goruntule");
  const f = uretimFiltresiCoz(await searchParams);
  const v = await uretimIhtiyaci(f);
  const sorgu = new URLSearchParams(Object.entries(uretimParametreleri(f)).filter((e): e is [string, string] => !!e[1])).toString();
  const uretilecekler = v.satirlar.filter((s) => s.uretilecek > 0);
  const eksikTeslimatlar = v.teslimatlar.filter((t) => t.eksikVar);
  const gecikmisSayisi = v.teslimatlar.filter((t) => t.gecikmis).length;
  const aralikMetni = `${f.baslangic ? g(f.baslangic) : "Gecikenler dahil"} – ${g(f.bitis)}`;

  return (
    <>
      {/* Yazdırma başlığı (ekranda gizli) */}
      <div className="mb-4 hidden items-center justify-between border-b border-slate-300 pb-3 print:flex">
        <Image src={logo} alt="Teknik Elmas" className="h-12 w-auto" />
        <div className="text-right">
          <p className="text-lg font-bold">Üretim ihtiyacı</p>
          <p className="text-sm">
            {aralikMetni}
            {f.minStokDahil && " · minimum stok dahil"}
          </p>
          <p className="text-xs text-slate-500">Hazırlanma: {tarihSaatBicimle(new Date())}</p>
        </div>
      </div>

      <div className="yazdirma-gizle">
        <SayfaBasligi
          baslik="Üretim ihtiyacı"
          aciklama="Açık teslimatlar tarih sırasıyla mevcut stoktan düşülerek hesaplanır."
          sag={
            <div className="flex flex-wrap gap-2">
              <YazdirDugmesi />
              <a href={`/api/uretim-ihtiyaci?format=pdf&${sorgu}`} className={dugmeSinifi("ikincil")}>
                PDF
              </a>
              <a href={`/api/uretim-ihtiyaci?format=xlsx&${sorgu}`} className={dugmeSinifi("birincil")}>
                Excel
              </a>
            </div>
          }
        />
        <Kart className="mb-4">
          <Form action="/uretim-ihtiyaci" className="grid gap-3 sm:grid-cols-[auto_auto_1fr_auto] sm:items-end">
            <div>
              <label htmlFor="baslangic" className="mb-1 block text-sm font-medium text-slate-700">
                Başlangıç <span className="font-normal text-slate-500">(boş: gecikenler dahil)</span>
              </label>
              <input id="baslangic" name="baslangic" type="date" defaultValue={f.baslangic} className={girdiSinifi} />
            </div>
            <div>
              <label htmlFor="bitis" className="mb-1 block text-sm font-medium text-slate-700">
                Bitiş
              </label>
              <input id="bitis" name="bitis" type="date" defaultValue={f.bitis} className={girdiSinifi} required />
            </div>
            <label className="flex h-11 items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="min" value="1" defaultChecked={f.minStokDahil} className="size-5 rounded accent-marka-700" />
              Minimum stok seviyesini de tamamla
            </label>
            <button type="submit" className={dugmeSinifi("ikincil")}>
              Hesapla
            </button>
          </Form>
        </Kart>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <OzetKarti etiket="Açık teslimat" deger={v.teslimatlar.length} />
        <OzetKarti etiket="Stok yetmeyen teslimat" deger={eksikTeslimatlar.length} vurgu={eksikTeslimatlar.length > 0} />
        <OzetKarti etiket="Üretilecek ürün çeşidi" deger={uretilecekler.length} vurgu={uretilecekler.length > 0} />
        <OzetKarti etiket="Gecikmiş teslimat" deger={gecikmisSayisi} vurgu={gecikmisSayisi > 0} />
      </div>

      <Kart baslik="Üretilmesi gereken ürünler" aciklama={`${aralikMetni}${f.minStokDahil ? " · minimum stok seviyesi dahil" : ""}`} className="mb-4 print:shadow-none print:ring-0">
        {v.satirlar.length === 0 ? (
          <p className="py-6 text-center text-slate-500">Bu aralıkta açık teslimat yok.</p>
        ) : uretilecekler.length === 0 ? (
          <p className="rounded-lg bg-emerald-50 px-4 py-3 font-medium text-emerald-800">
            Mevcut stok bu aralıktaki bütün teslimatlara yetiyor; üretim gerekmiyor.
          </p>
        ) : null}
        {uretilecekler.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Ürün</th>
                  <th className="py-2 pr-3 text-right font-medium">İhtiyaç</th>
                  <th className="py-2 pr-3 text-right font-medium">Mevcut stok</th>
                  <th className="py-2 pr-3 text-right font-medium">Eksik</th>
                  {f.minStokDahil && <th className="py-2 pr-3 text-right font-medium">Min. stok için</th>}
                  <th className="py-2 pr-3 text-right font-medium">Üretilecek</th>
                  <th className="py-2 font-medium whitespace-nowrap">İlk ihtiyaç</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uretilecekler.map((s) => (
                  <tr key={s.urunId} className="align-top">
                    <td className="py-2.5 pr-3">
                      <Link href={`/urunler/${s.urunId}`} className="font-medium hover:text-marka-700">
                        {s.ad}
                      </Link>
                      <div className="font-mono text-xs text-slate-500">{s.urunNo}</div>
                      {s.oncekiAyrilan > 0 && (
                        <div className="text-xs text-slate-500">Önceki teslimatlara ayrılan: {sayiBicimle(s.oncekiAyrilan)}</div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">{sayiBicimle(s.ihtiyac)}</td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">{sayiBicimle(s.mevcutStok)}</td>
                    <td className={`py-2.5 pr-3 text-right tabular-nums ${s.eksik > 0 ? "font-semibold text-red-700" : "text-slate-400"}`}>{sayiBicimle(s.eksik)}</td>
                    {f.minStokDahil && <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">{sayiBicimle(s.minIcinGereken)}</td>}
                    <td className="py-2.5 pr-3 text-right text-base font-bold whitespace-nowrap tabular-nums">
                      {sayiBicimle(s.uretilecek)} <span className="text-xs font-normal text-slate-500">{s.birim}</span>
                    </td>
                    <td className="py-2.5 whitespace-nowrap tabular-nums">
                      {g(s.ilkEksikTarihi ?? s.ilkIhtiyacTarihi)}
                      {s.ilkEksikTarihi && s.ilkEksikTarihi < v.bugun && <div className="text-xs font-semibold text-red-700">gecikmiş</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Kart>

      {eksikTeslimatlar.length > 0 && (
        <Kart baslik="Teslimat bazında eksikler" aciklama="Stok tarih sırasıyla dağıtıldığında hangi teslimatta hangi ürünün eksik kalacağı." className="print:break-before-page print:shadow-none print:ring-0">
          <ul className="space-y-3">
            {eksikTeslimatlar.map((t) => (
              <li key={t.id} className="rounded-lg p-3 ring-1 ring-red-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold tabular-nums">{g(t.teslimTarihi)}</span>
                  <Link href={`/teslimatlar/${t.id}`} className="font-semibold hover:text-marka-700">
                    {t.musteriAdi}
                  </Link>
                  <Rozet renk={t.durum === "HAZIRLANIYOR" ? "sari" : "marka"}>{TESLIMAT_DURUM_ADLARI[t.durum]}</Rozet>
                  {t.gecikmis && <Rozet renk="kirmizi">Gecikmiş</Rozet>}
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {t.kalemler
                    .filter((k) => k.eksik > 0)
                    .map((k) => (
                      <li key={k.urunId} className="flex flex-wrap gap-x-3">
                        <span className="min-w-0 flex-1">
                          {k.ad} <span className="font-mono text-xs text-slate-500">{k.urunNo}</span>
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          gereken {sayiBicimle(k.ihtiyac)} · karşılanan {sayiBicimle(k.karsilanan)}
                        </span>
                        <span className="font-semibold text-red-700 tabular-nums">
                          eksik {sayiBicimle(k.eksik)} {k.birim}
                        </span>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
        </Kart>
      )}
    </>
  );
}

function OzetKarti({ etiket, deger, vurgu }: { etiket: string; deger: number; vurgu?: boolean }) {
  return (
    <div className={`rounded-xl p-4 ring-1 ${vurgu ? "bg-red-50 ring-red-200" : "bg-white ring-slate-200"}`}>
      <p className="text-sm text-slate-500">{etiket}</p>
      <p className={`text-3xl font-bold tabular-nums ${vurgu ? "text-red-700" : "text-slate-900"}`}>{deger}</p>
    </div>
  );
}
