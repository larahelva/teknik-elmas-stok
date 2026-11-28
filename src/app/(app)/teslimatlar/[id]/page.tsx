import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bildirim } from "@/components/ui/Bildirim";
import { Kart } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { TESLIMAT_DURUM_ADLARI } from "@/lib/etiketler";
import { gunBicimle, sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { acikTeslimatEksikHesabi, gunMetni } from "@/server/teslimatServisi";
import { TeslimatIslemleri } from "./TeslimatIslemleri";

export const metadata: Metadata = { title: "Teslimat" };

const DURUM_ROZET = { PLANLANDI: "marka", HAZIRLANIYOR: "sari", TESLIM_EDILDI: "yesil", IPTAL: "gri" } as const;

export default async function TeslimatDetaySayfasi({ params, searchParams }: PageProps<"/teslimatlar/[id]">) {
  const ben = await izinGerekli("teslimat.goruntule");
  const { id } = await params;
  const { kaydedildi } = await searchParams;
  const t = await db.teslimat.findUnique({
    where: { id },
    include: {
      olusturan: { select: { adSoyad: true } },
      kalemler: {
        include: { urun: { select: { id: true, urunNo: true, ad: true, mevcutStok: true, birim: { select: { kisaltma: true } } } } },
        orderBy: { id: "asc" },
      },
      hareketler: { include: { urun: { select: { ad: true, birim: { select: { kisaltma: true } } } }, kullanici: { select: { adSoyad: true } } } },
    },
  });
  if (!t) notFound();

  const acik = t.durum === "PLANLANDI" || t.durum === "HAZIRLANIYOR";
  const hesap = acik ? (await acikTeslimatEksikHesabi()).teslimatlar.get(t.id) : undefined;
  const kalemSonuc = new Map(hesap?.kalemler.map((k) => [k.urunId, k]) ?? []);
  const gecikmis = acik && gunMetni(t.teslimTarihi) < istanbulBugun();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/teslimatlar" className="text-sm font-medium text-marka-700 hover:underline">
          ← Takvim
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{t.musteriAdi}</h1>
          <Rozet renk={DURUM_ROZET[t.durum]}>{TESLIMAT_DURUM_ADLARI[t.durum]}</Rozet>
          {hesap?.eksikVar && <Rozet renk="kirmizi">⚠ Stok yetmiyor</Rozet>}
          {gecikmis && <Rozet renk="kirmizi">Teslim tarihi geçti</Rozet>}
        </div>
        <p className="mt-1 text-slate-600">
          Teslim tarihi: <strong>{gunBicimle(t.teslimTarihi)}</strong>
          {t.teslimEdilmeTarihi && <> · Teslim edildi: {tarihSaatBicimle(t.teslimEdilmeTarihi)}</>}
        </p>
        <p className="text-sm text-slate-500">
          Oluşturan: {t.olusturan.adSoyad} · {tarihSaatBicimle(t.olusturulma)}
        </p>
      </div>

      {kaydedildi && <Bildirim durum={{ basarili: "Teslimat kaydedildi." }} />}

      {hesap?.eksikVar && (
        <div className="rounded-xl bg-red-50 p-4 text-red-900 ring-1 ring-red-200">
          <p className="font-semibold">Bu teslimat için stok yetmiyor.</p>
          <p className="text-sm">
            Stok, tarih sırasıyla önceki açık teslimatlara ayrıldıktan sonra kalan miktara göre hesaplandı. Eksik miktarlar aşağıda kırmızı.
          </p>
        </div>
      )}

      <Kart baslik="İşlemler">
        <TeslimatIslemleri
          id={t.id}
          musteriAdi={t.musteriAdi}
          durum={t.durum}
          durumDegistirebilir={izinVarMi(ben, "teslimat.durumDegistir")}
          yonetebilir={izinVarMi(ben, "teslimat.yonet")}
          kalemler={t.kalemler.map((k) => ({
            ad: k.urun.ad,
            urunNo: k.urun.urunNo,
            miktar: k.miktar.toString(),
            birim: k.urun.birim.kisaltma,
            mevcutStok: k.urun.mevcutStok.toString(),
          }))}
        />
      </Kart>

      <Kart baslik={`Ürün kalemleri (${t.kalemler.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Ürün</th>
                <th className="py-2 pr-3 text-right font-medium">Miktar</th>
                <th className="py-2 pr-3 text-right font-medium">Mevcut stok</th>
                {acik && <th className="py-2 text-right font-medium">Bu teslimata kalan / eksik</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {t.kalemler.map((k) => {
                const s = kalemSonuc.get(k.urunId);
                return (
                  <tr key={k.id} className={s && s.eksik > 0 ? "bg-red-50" : ""}>
                    <td className="py-2.5 pr-3">
                      <Link href={`/urunler/${k.urun.id}`} className="font-medium hover:text-marka-700">
                        {k.urun.ad}
                      </Link>
                      <div className="font-mono text-xs text-slate-500">{k.urun.urunNo}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">
                      {sayiBicimle(k.miktar)} {k.urun.birim.kisaltma}
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums text-slate-600">{sayiBicimle(k.urun.mevcutStok)}</td>
                    {acik && (
                      <td className="py-2.5 text-right tabular-nums">
                        {s && s.eksik > 0 ? (
                          <span className="font-bold text-red-700">
                            {sayiBicimle(s.eksik)} {k.urun.birim.kisaltma} eksik
                          </span>
                        ) : (
                          <span className="text-emerald-700">Yeterli</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Kart>

      {t.not && (
        <Kart baslik="Not">
          <p className="whitespace-pre-line text-slate-700">{t.not}</p>
        </Kart>
      )}

      {t.hareketler.length > 0 && (
        <Kart baslik="Yapılan stok çıkışları">
          <ul className="divide-y divide-slate-100 text-sm">
            {t.hareketler.map((h) => (
              <li key={h.id} className="flex flex-wrap gap-x-4 py-2">
                <span className="font-medium">{h.urun.ad}</span>
                <span className="font-semibold text-amber-700 tabular-nums">
                  −{sayiBicimle(h.miktar)} {h.urun.birim.kisaltma}
                </span>
                <span className="text-slate-500 tabular-nums">
                  {sayiBicimle(h.oncekiStok)} → {sayiBicimle(h.sonrakiStok)}
                </span>
                <span className="ml-auto text-slate-500">
                  {h.kullanici.adSoyad} · {tarihSaatBicimle(h.tarih)}
                </span>
              </li>
            ))}
          </ul>
        </Kart>
      )}
    </div>
  );
}
