import Link from "next/link";
import { Ikon } from "@/components/kabuk/Ikon";
import { Kart } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { oturumGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { HAREKET_TURU_ADLARI, TESLIMAT_DURUM_ADLARI } from "@/lib/etiketler";
import { gunBicimle, sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { acikTeslimatEksikHesabi, gundenTarih, gunMetni } from "@/server/teslimatServisi";

const DURUM_ROZET = { PLANLANDI: "marka", HAZIRLANIYOR: "sari", TESLIM_EDILDI: "yesil", IPTAL: "gri" } as const;
const gun = (s: string) => gunBicimle(`${s}T00:00:00Z`);

export default async function AnaSayfa() {
  const k = await oturumGerekli();
  const urunGorur = izinVarMi(k, "urun.goruntule");
  const teslimatGorur = izinVarMi(k, "teslimat.goruntule");
  const tumHareketler = izinVarMi(k, "hareket.goruntule");
  const bugun = istanbulBugun();
  const yediGunSonra = gunMetni(new Date(gundenTarih(bugun).getTime() + 7 * 86_400_000));

  const [kritikUrunler, kritikSayi, yaklasanlar, eksikHesap, sonHareketler] = await Promise.all([
    urunGorur
      ? db.$queryRaw<{ id: string; urunNo: string; ad: string; mevcutStok: string; minStok: string; birim: string }[]>`
          SELECT u.id, u."urunNo", u.ad, u."mevcutStok"::text AS "mevcutStok", u."minStok"::text AS "minStok", b.kisaltma AS birim
          FROM urun u JOIN birim b ON b.id = u."birimId"
          WHERE u.aktif AND u."mevcutStok" < u."minStok"
          ORDER BY (u."mevcutStok" / NULLIF(u."minStok", 0)) ASC, u.ad ASC
          LIMIT 8`
      : Promise.resolve([]),
    urunGorur ? db.urun.count({ where: { aktif: true, mevcutStok: { lt: db.urun.fields.minStok } } }) : Promise.resolve(0),
    teslimatGorur
      ? db.teslimat.findMany({
          where: { durum: { in: ["PLANLANDI", "HAZIRLANIYOR"] }, teslimTarihi: { gte: gundenTarih(bugun), lte: gundenTarih(yediGunSonra) } },
          orderBy: [{ teslimTarihi: "asc" }, { olusturulma: "asc" }],
          select: { id: true, musteriAdi: true, teslimTarihi: true, durum: true, _count: { select: { kalemler: true } } },
        })
      : Promise.resolve([]),
    teslimatGorur ? acikTeslimatEksikHesabi() : Promise.resolve(null),
    db.stokHareketi.findMany({
      where: tumHareketler ? {} : { kullaniciId: k.id },
      orderBy: [{ tarih: "desc" }, { id: "desc" }],
      take: 10,
      select: {
        id: true,
        tur: true,
        miktar: true,
        oncekiStok: true,
        sonrakiStok: true,
        tarih: true,
        aciklama: true,
        urun: { select: { id: true, ad: true, birim: { select: { kisaltma: true } } } },
        kullanici: { select: { adSoyad: true } },
      },
    }),
  ]);

  const eksikIdler = eksikHesap ? [...eksikHesap.teslimatlar.values()].filter((t) => t.eksikVar).map((t) => t.id) : [];
  const eksikTeslimatlar = eksikIdler.length
    ? await db.teslimat.findMany({
        where: { id: { in: eksikIdler } },
        orderBy: [{ teslimTarihi: "asc" }, { olusturulma: "asc" }],
        select: { id: true, musteriAdi: true, teslimTarihi: true, durum: true },
      })
    : [];
  const eksikVarMi = (id: string) => eksikHesap?.teslimatlar.get(id)?.eksikVar ?? false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Hoş geldiniz, {k.adSoyad.split(" ")[0]}</h1>
        <p className="mt-1 text-slate-600">{new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "full" }).format(new Date())}</p>
      </div>

      {izinVarMi(k, "stok.hareket") && (
        <Link href="/stok" className="flex items-center gap-4 rounded-2xl bg-marka-700 p-5 text-white shadow-sm hover:bg-marka-800 sm:p-6">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Ikon ad="stok" className="size-8" />
          </span>
          <span>
            <span className="block text-xl font-bold">Stok giriş / çıkış</span>
            <span className="block text-marka-100">Barkod okut, miktarı gir, kaydet.</span>
          </span>
        </Link>
      )}

      {(urunGorur || teslimatGorur) && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {urunGorur && <Sayac etiket="Kritik stoktaki ürün" deger={kritikSayi} href="/urunler?durum=kritik" kirmizi={kritikSayi > 0} />}
          {teslimatGorur && <Sayac etiket="Önümüzdeki 7 gün teslimat" deger={yaklasanlar.length} href="/teslimatlar" />}
          {teslimatGorur && (
            <Sayac
              etiket="Stok yetmeyen teslimat"
              deger={eksikTeslimatlar.length}
              href={izinVarMi(k, "uretim.goruntule") ? "/uretim-ihtiyaci" : "/teslimatlar"}
              kirmizi={eksikTeslimatlar.length > 0}
            />
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {urunGorur && (
          <Kart
            baslik="Kritik stoktaki ürünler"
            sag={
              kritikSayi > 0 && (
                <Link href="/urunler?durum=kritik" className="text-sm font-medium text-marka-700 hover:underline">
                  Tümü ({kritikSayi}) →
                </Link>
              )
            }
          >
            {kritikUrunler.length === 0 ? (
              <p className="text-emerald-700">✓ Minimum seviyenin altında ürün yok.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {kritikUrunler.map((u) => (
                  <li key={u.id}>
                    <Link href={`/urunler/${u.id}`} className="flex items-center gap-3 py-2.5 hover:text-marka-700">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{u.ad}</span>
                        <span className="font-mono text-xs text-slate-500">{u.urunNo}</span>
                      </span>
                      <span className="text-right text-sm tabular-nums">
                        <span className="font-bold text-red-700">{sayiBicimle(u.mevcutStok)}</span>
                        <span className="text-slate-500">
                          {" "}
                          / min {sayiBicimle(u.minStok)} {u.birim}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Kart>
        )}

        {teslimatGorur && (
          <Kart
            baslik="Önümüzdeki 7 günün teslimatları"
            sag={
              <Link href="/teslimatlar" className="text-sm font-medium text-marka-700 hover:underline">
                Takvim →
              </Link>
            }
          >
            {yaklasanlar.length === 0 ? (
              <p className="text-slate-500">Önümüzdeki 7 günde açık teslimat yok.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {yaklasanlar.map((t) => (
                  <li key={t.id}>
                    <Link href={`/teslimatlar/${t.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:text-marka-700">
                      <span className="w-24 shrink-0 text-sm font-semibold tabular-nums">{gun(gunMetni(t.teslimTarihi))}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{t.musteriAdi}</span>
                      <Rozet renk={DURUM_ROZET[t.durum]}>{TESLIMAT_DURUM_ADLARI[t.durum]}</Rozet>
                      {eksikVarMi(t.id) && <Rozet renk="kirmizi">⚠ Stok yetmiyor</Rozet>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Kart>
        )}

        {teslimatGorur && eksikTeslimatlar.length > 0 && (
          <Kart
            baslik="Eksik ürünü olan teslimatlar"
            aciklama="Stok, teslim tarihi sırasıyla dağıtıldığında yetmeyenler."
            sag={
              izinVarMi(k, "uretim.goruntule") && (
                <Link href="/uretim-ihtiyaci" className="text-sm font-medium text-marka-700 hover:underline">
                  Üretim ihtiyacı →
                </Link>
              )
            }
          >
            <ul className="divide-y divide-slate-100">
              {eksikTeslimatlar.slice(0, 8).map((t) => {
                const g = gunMetni(t.teslimTarihi);
                return (
                  <li key={t.id}>
                    <Link href={`/teslimatlar/${t.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:text-marka-700">
                      <span className="w-24 shrink-0 text-sm font-semibold tabular-nums">{gun(g)}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">{t.musteriAdi}</span>
                      {g < bugun && <Rozet renk="kirmizi">Gecikmiş</Rozet>}
                      <span className="text-sm text-red-700">
                        {eksikHesap?.teslimatlar.get(t.id)?.kalemler.filter((x) => x.eksik > 0).length} üründe eksik
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Kart>
        )}

        <Kart
          baslik={tumHareketler ? "Son 10 stok hareketi" : "Son 10 işlemim"}
          sag={
            tumHareketler && (
              <Link href="/hareketler" className="text-sm font-medium text-marka-700 hover:underline">
                Hareket geçmişi →
              </Link>
            )
          }
        >
          {sonHareketler.length === 0 ? (
            <p className="text-slate-500">Henüz stok hareketi yok.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {sonHareketler.map((h) => {
                const artis = h.tur !== "CIKIS" && h.miktar.gt(0);
                return (
                  <li key={h.id} className="flex items-center gap-3 py-2.5">
                    <span className={`w-20 shrink-0 text-right font-bold tabular-nums ${artis ? "text-emerald-700" : "text-amber-700"}`}>
                      {artis ? "+" : "−"}
                      {sayiBicimle(h.miktar.abs())}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{h.urun.ad}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {HAREKET_TURU_ADLARI[h.tur]} · {sayiBicimle(h.oncekiStok)} → {sayiBicimle(h.sonrakiStok)} {h.urun.birim.kisaltma}
                        {tumHareketler && ` · ${h.kullanici.adSoyad}`}
                        {h.aciklama && ` · ${h.aciklama}`}
                      </span>
                    </span>
                    <span className="hidden text-xs whitespace-nowrap text-slate-500 sm:inline">{tarihSaatBicimle(h.tarih)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Kart>
      </div>
    </div>
  );
}

function Sayac({ etiket, deger, href, kirmizi }: { etiket: string; deger: number; href: string; kirmizi?: boolean }) {
  return (
    <Link href={href} className={`rounded-xl p-4 ring-1 transition-colors ${kirmizi ? "bg-red-50 ring-red-200 hover:bg-red-100" : "bg-white ring-slate-200 hover:bg-slate-50"}`}>
      <p className="text-sm text-slate-500">{etiket}</p>
      <p className={`text-3xl font-bold tabular-nums ${kirmizi ? "text-red-700" : "text-slate-900"}`}>{deger}</p>
    </Link>
  );
}
