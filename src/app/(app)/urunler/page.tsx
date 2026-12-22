import type { Metadata } from "next";
import Link from "next/link";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { Sayfalama } from "@/components/ui/Sayfalama";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { sayiBicimle } from "@/lib/format";
import { kritikMi } from "@/server/stok/hesap";
import { kritikUrunSayisi, urunFiltresiCoz, urunleriListele } from "@/server/urunServisi";
import { UrunFiltresi } from "./UrunFiltresi";

export const metadata: Metadata = { title: "Ürünler" };

export default async function UrunlerSayfasi({ searchParams }: PageProps<"/urunler">) {
  const ben = await izinGerekli("urun.goruntule");
  const f = urunFiltresiCoz(await searchParams);
  const [{ urunler, toplam, sayfaSayisi }, kategoriler, kritikSayi] = await Promise.all([
    urunleriListele(f),
    db.kategori.findMany({ orderBy: { ad: "asc" }, select: { id: true, ad: true } }),
    kritikUrunSayisi(),
  ]);
  const yonetebilir = izinVarMi(ben, "urun.ekle");
  const filtreVar = !!(f.q || f.kategoriId || f.durum !== "aktif");
  const excelSorgu = new URLSearchParams(
    Object.entries({ q: f.q, kategori: f.kategoriId, durum: f.durum === "aktif" ? undefined : f.durum }).filter(
      (e): e is [string, string] => !!e[1],
    ),
  ).toString();

  return (
    <>
      <SayfaBasligi
        baslik="Ürünler"
        aciklama={`${sayiBicimle(toplam)} ürün${filtreVar ? " (filtreli)" : ""}`}
        sag={
          <div className="flex flex-wrap gap-2">
            {/* Sayfadaki filtrelerle güncel stok listesi */}
            <a href={`/api/disa-aktar/stok${excelSorgu ? `?${excelSorgu}` : ""}`} className={dugmeSinifi(yonetebilir ? "ikincil" : "birincil")}>
              Excel indir
            </a>
            {yonetebilir && (
              <Link href="/urunler/yeni" className={dugmeSinifi("birincil")}>
                + Yeni ürün
              </Link>
            )}
          </div>
        }
      />

      {kritikSayi > 0 && f.durum !== "kritik" && (
        <Link
          href="/urunler?durum=kritik"
          className="mb-4 flex items-center gap-3 rounded-xl bg-red-50 px-4 py-3 font-medium text-red-800 ring-1 ring-red-200 hover:bg-red-100"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">{kritikSayi}</span>
          ürün kritik stok seviyesinin altında. Görmek için dokunun →
        </Link>
      )}

      <Kart>
        <UrunFiltresi q={f.q} kategoriId={f.kategoriId} durum={f.durum} kategoriler={kategoriler} />

        {urunler.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            {filtreVar ? (
              <>
                Aramanıza uyan ürün bulunamadı.{" "}
                <Link href="/urunler" className="font-medium text-marka-700 underline">
                  Filtreleri temizle
                </Link>
              </>
            ) : yonetebilir ? (
              <>
                Henüz ürün yok.{" "}
                <Link href="/urunler/yeni" className="font-medium text-marka-700 underline">
                  İlk ürünü ekleyin
                </Link>
              </>
            ) : (
              "Henüz ürün yok."
            )}
          </div>
        ) : (
          <>
            {/* Masaüstü: tablo */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 text-sm text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Ürün no</th>
                    <th className="py-2 pr-3 font-medium">Ürün</th>
                    <th className="hidden py-2 pr-3 font-medium lg:table-cell">Barkod</th>
                    <th className="py-2 pr-3 text-right font-medium">Stok</th>
                    <th className="py-2 text-right font-medium">Min.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {urunler.map((u) => {
                    const kritik = u.aktif && kritikMi(u.mevcutStok, u.minStok);
                    return (
                      <tr key={u.id} className={`group relative ${kritik ? "bg-red-50" : "hover:bg-slate-50"}`}>
                        <td className={`py-2.5 pr-3 font-mono text-sm ${kritik ? "border-l-4 border-red-500 pl-2" : "pl-3"}`}>{u.urunNo}</td>
                        <td className="py-2.5 pr-3">
                          <Link href={`/urunler/${u.id}`} className="font-medium text-slate-900 after:absolute after:inset-0 group-hover:text-marka-700">
                            {u.ad}
                          </Link>
                          <div className="flex flex-wrap gap-1.5 text-sm text-slate-500">
                            {u.kategori?.ad}
                            {!u.aktif && <Rozet>Pasif</Rozet>}
                          </div>
                        </td>
                        <td className="hidden py-2.5 pr-3 font-mono text-sm text-slate-600 lg:table-cell">{u.barkod ?? "—"}</td>
                        <td className={`py-2.5 pr-3 text-right font-semibold tabular-nums ${kritik ? "text-red-700" : ""}`}>
                          {sayiBicimle(u.mevcutStok)} <span className="font-normal text-slate-500">{u.birim.kisaltma}</span>
                          {kritik && (
                            <div>
                              <Rozet renk="kirmizi">Kritik</Rozet>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-slate-600">{sayiBicimle(u.minStok)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobil: kartlar */}
            <ul className="mt-4 space-y-2 md:hidden">
              {urunler.map((u) => {
                const kritik = u.aktif && kritikMi(u.mevcutStok, u.minStok);
                return (
                  <li key={u.id}>
                    <Link
                      href={`/urunler/${u.id}`}
                      className={`flex items-center gap-3 rounded-lg p-3 ring-1 ${kritik ? "bg-red-50 ring-red-300" : "ring-slate-200 active:bg-slate-50"}`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{u.ad}</p>
                        <p className="truncate font-mono text-sm text-slate-500">
                          {u.urunNo}
                          {u.kategori && <span className="font-sans"> · {u.kategori.ad}</span>}
                        </p>
                        {!u.aktif && <Rozet>Pasif</Rozet>}
                      </div>
                      <div className="text-right">
                        <p className={`text-lg font-bold tabular-nums ${kritik ? "text-red-700" : ""}`}>{sayiBicimle(u.mevcutStok)}</p>
                        <p className="text-xs text-slate-500">
                          {u.birim.kisaltma} · min {sayiBicimle(u.minStok)}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Sayfalama
              sayfa={f.sayfa}
              sayfaSayisi={sayfaSayisi}
              yol="/urunler"
              parametreler={{ q: f.q, kategori: f.kategoriId, durum: f.durum === "aktif" ? undefined : f.durum }}
            />
          </>
        )}
      </Kart>
    </>
  );
}
