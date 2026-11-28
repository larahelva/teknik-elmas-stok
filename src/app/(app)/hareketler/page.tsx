import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { girdiSinifi } from "@/components/ui/Alan";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { Sayfalama } from "@/components/ui/Sayfalama";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { HAREKET_TURU_ADLARI } from "@/lib/etiketler";
import { sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import { hareketFiltresiCoz, hareketFiltresiParametreleri, hareketleriListele } from "@/server/hareketServisi";

export const metadata: Metadata = { title: "Hareket geçmişi" };

function etiketSinifi() {
  return "mb-1 block text-sm font-medium text-slate-700";
}

export default async function HareketlerSayfasi({ searchParams }: PageProps<"/hareketler">) {
  const ben = await izinGerekli("hareket.goruntule");
  const f = hareketFiltresiCoz(await searchParams);
  const [{ hareketler, toplam, sayfaSayisi }, kullanicilar] = await Promise.all([
    hareketleriListele(f),
    db.kullanici.findMany({ orderBy: { adSoyad: "asc" }, select: { id: true, adSoyad: true, aktif: true } }),
  ]);
  const parametreler = hareketFiltresiParametreleri(f);
  const sorgu = new URLSearchParams(Object.entries(parametreler).filter((e): e is [string, string] => !!e[1])).toString();
  const filtreVar = sorgu.length > 0;
  const disaAktarabilir = izinVarMi(ben, "hareket.disaAktar");

  return (
    <>
      <SayfaBasligi
        baslik="Hareket geçmişi"
        aciklama={`${sayiBicimle(toplam)} hareket${filtreVar ? " (filtreli)" : ""}`}
        sag={
          disaAktarabilir && (
            <div className="flex gap-2">
              <a href={`/api/disa-aktar/hareketler?format=xlsx${sorgu ? `&${sorgu}` : ""}`} className={dugmeSinifi("birincil")}>
                Excel indir
              </a>
              <a href={`/api/disa-aktar/hareketler?format=csv${sorgu ? `&${sorgu}` : ""}`} className={dugmeSinifi("ikincil")}>
                CSV
              </a>
            </div>
          )
        }
      />

      <Kart className="mb-4">
        <Form action="/hareketler" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto_auto_auto] lg:items-end">
          <div>
            <label htmlFor="q" className={etiketSinifi()}>
              Ürün
            </label>
            <input id="q" name="q" type="search" defaultValue={f.q} placeholder="Ad, ürün no veya barkod" className={girdiSinifi} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="kullanici" className={etiketSinifi()}>
              İşlemi yapan
            </label>
            <select id="kullanici" name="kullanici" defaultValue={f.kullaniciId ?? ""} className={girdiSinifi}>
              <option value="">Herkes</option>
              {kullanicilar.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.adSoyad}
                  {k.aktif ? "" : " (pasif)"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tur" className={etiketSinifi()}>
              İşlem türü
            </label>
            <select id="tur" name="tur" defaultValue={f.tur ?? ""} className={girdiSinifi}>
              <option value="">Tümü</option>
              {Object.entries(HAREKET_TURU_ADLARI).map(([k, ad]) => (
                <option key={k} value={k}>
                  {ad}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="baslangic" className={etiketSinifi()}>
              Başlangıç
            </label>
            <input id="baslangic" name="baslangic" type="date" defaultValue={f.baslangic} className={girdiSinifi} />
          </div>
          <div>
            <label htmlFor="bitis" className={etiketSinifi()}>
              Bitiş
            </label>
            <input id="bitis" name="bitis" type="date" defaultValue={f.bitis} className={girdiSinifi} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className={dugmeSinifi("ikincil", "normal", "flex-1")}>
              Filtrele
            </button>
            {filtreVar && (
              <Link href="/hareketler" className={dugmeSinifi("hayalet")}>
                Temizle
              </Link>
            )}
          </div>
        </Form>
      </Kart>

      <Kart>
        {hareketler.length === 0 ? (
          <p className="py-10 text-center text-slate-500">{filtreVar ? "Bu filtrelere uyan hareket yok." : "Henüz stok hareketi yok."}</p>
        ) : (
          <>
            {/* Masaüstü */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Tarih</th>
                    <th className="py-2 pr-3 font-medium">Ürün</th>
                    <th className="py-2 pr-3 font-medium">İşlem</th>
                    <th className="py-2 pr-3 text-right font-medium">Miktar</th>
                    <th className="py-2 pr-3 text-right font-medium">Stok</th>
                    <th className="py-2 pr-3 font-medium">Yapan</th>
                    <th className="py-2 font-medium">Açıklama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hareketler.map((h) => {
                    const artis = h.tur !== "CIKIS" && h.miktar.gt(0);
                    return (
                      <tr key={h.id} className="align-top">
                        <td className="py-2.5 pr-3 whitespace-nowrap text-slate-600 tabular-nums">{tarihSaatBicimle(h.tarih)}</td>
                        <td className="py-2.5 pr-3">
                          <Link href={`/urunler/${h.urun.id}`} className="font-medium text-slate-900 hover:text-marka-700">
                            {h.urun.ad}
                          </Link>
                          <div className="font-mono text-xs text-slate-500">{h.urun.urunNo}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Rozet renk={h.tur === "GIRIS" ? "yesil" : h.tur === "CIKIS" ? "sari" : "mavi"}>{HAREKET_TURU_ADLARI[h.tur]}</Rozet>
                        </td>
                        <td className={`py-2.5 pr-3 text-right font-semibold whitespace-nowrap tabular-nums ${artis ? "text-emerald-700" : "text-amber-700"}`}>
                          {artis ? "+" : "−"}
                          {sayiBicimle(h.miktar.abs())} <span className="font-normal text-slate-500">{h.urun.birim.kisaltma}</span>
                        </td>
                        <td className="py-2.5 pr-3 text-right whitespace-nowrap text-slate-600 tabular-nums">
                          {sayiBicimle(h.oncekiStok)} → {sayiBicimle(h.sonrakiStok)}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">{h.kullanici.adSoyad}</td>
                        <td className="py-2.5 text-slate-600">
                          {h.aciklama}
                          {h.teslimat && <div className="text-xs text-slate-500">Teslimat: {h.teslimat.musteriAdi}</div>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobil */}
            <ul className="divide-y divide-slate-100 lg:hidden">
              {hareketler.map((h) => {
                const artis = h.tur !== "CIKIS" && h.miktar.gt(0);
                return (
                  <li key={h.id} className="py-3">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <Link href={`/urunler/${h.urun.id}`} className="font-medium">
                          {h.urun.ad}
                        </Link>
                        <p className="text-sm text-slate-500">
                          {HAREKET_TURU_ADLARI[h.tur]} · {sayiBicimle(h.oncekiStok)} → {sayiBicimle(h.sonrakiStok)} {h.urun.birim.kisaltma}
                        </p>
                        <p className="text-sm text-slate-500">
                          {h.kullanici.adSoyad} · {tarihSaatBicimle(h.tarih)}
                        </p>
                        {h.aciklama && <p className="text-sm text-slate-600">{h.aciklama}</p>}
                      </div>
                      <span className={`text-lg font-bold tabular-nums ${artis ? "text-emerald-700" : "text-amber-700"}`}>
                        {artis ? "+" : "−"}
                        {sayiBicimle(h.miktar.abs())}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Sayfalama sayfa={f.sayfa} sayfaSayisi={sayfaSayisi} yol="/hareketler" parametreler={parametreler} />
          </>
        )}
      </Kart>
    </>
  );
}
