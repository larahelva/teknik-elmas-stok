import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bildirim } from "@/components/ui/Bildirim";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { Kart } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { HAREKET_TURU_ADLARI } from "@/lib/etiketler";
import { sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import { kritikMi } from "@/server/stok/hesap";
import { urunSilinebilirMi } from "@/server/urunServisi";
import { UrunIslemleri } from "./UrunIslemleri";

export async function generateMetadata({ params }: PageProps<"/urunler/[id]">): Promise<Metadata> {
  const { id } = await params;
  const u = await db.urun.findUnique({ where: { id }, select: { ad: true } });
  return { title: u?.ad ?? "Ürün" };
}

export default async function UrunDetaySayfasi({ params, searchParams }: PageProps<"/urunler/[id]">) {
  const ben = await izinGerekli("urun.goruntule");
  const { id } = await params;
  const { kaydedildi } = await searchParams;
  const u = await db.urun.findUnique({
    where: { id },
    include: {
      birim: true,
      kategori: true,
      hareketler: { orderBy: { tarih: "desc" }, take: 20, include: { kullanici: { select: { adSoyad: true } } } },
      _count: { select: { hareketler: true } },
    },
  });
  if (!u) notFound();

  const kritik = u.aktif && kritikMi(u.mevcutStok, u.minStok);
  const duzenleyebilir = izinVarMi(ben, "urun.duzenle");
  const yonetebilir = izinVarMi(ben, "urun.yonet");
  const silinebilir = yonetebilir && (await urunSilinebilirMi(u.id));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/urunler" className="text-sm font-medium text-marka-700 hover:underline">
          ← Ürünler
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{u.ad}</h1>
          {!u.aktif && <Rozet>Pasif</Rozet>}
          {kritik && <Rozet renk="kirmizi">Kritik stok</Rozet>}
        </div>
        <p className="mt-1 font-mono text-slate-600">
          {u.urunNo}
          {u.barkod && <span> · {u.barkod}</span>}
        </p>
      </div>

      {kaydedildi && <Bildirim durum={{ basarili: "Ürün kaydedildi." }} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`rounded-xl p-5 ring-1 sm:col-span-2 ${kritik ? "bg-red-50 ring-red-300" : "bg-white ring-slate-200"}`}>
          <p className="text-sm font-medium text-slate-500">Mevcut stok</p>
          <p className={`mt-1 text-4xl font-bold tabular-nums ${kritik ? "text-red-700" : "text-slate-900"}`}>
            {sayiBicimle(u.mevcutStok)} <span className="text-xl font-medium text-slate-500">{u.birim.ad.toLocaleLowerCase("tr-TR")}</span>
          </p>
          {kritik && (
            <p className="mt-2 font-medium text-red-700">
              Minimum seviyenin ({sayiBicimle(u.minStok)}) altında — {sayiBicimle(u.minStok.minus(u.mevcutStok))} {u.birim.kisaltma} eksik.
            </p>
          )}
        </div>
        <div className="rounded-xl bg-white p-5 ring-1 ring-slate-200">
          <p className="text-sm font-medium text-slate-500">Minimum stok</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {sayiBicimle(u.minStok)} <span className="text-base font-normal text-slate-500">{u.birim.kisaltma}</span>
          </p>
          <p className="mt-3 text-sm text-slate-500">Kategori</p>
          <p className="font-medium">{u.kategori?.ad ?? "—"}</p>
        </div>
      </div>

      {u.aktif && izinVarMi(ben, "stok.hareket") && (
        <Link href={`/stok?urun=${u.id}`} className={dugmeSinifi("birincil", "buyuk", "w-full sm:w-auto")}>
          Bu ürüne stok giriş / çıkışı yap
        </Link>
      )}

      {u.aciklama && (
        <Kart baslik="Açıklama">
          <p className="whitespace-pre-line text-slate-700">{u.aciklama}</p>
        </Kart>
      )}

      {duzenleyebilir && (
        <Kart baslik="İşlemler">
          <UrunIslemleri id={u.id} ad={u.ad} aktif={u.aktif} silinebilir={silinebilir} yonetebilir={yonetebilir} />
        </Kart>
      )}

      <Kart
        baslik="Son stok hareketleri"
        aciklama={u._count.hareketler > 20 ? `Son 20 hareket (toplam ${u._count.hareketler})` : undefined}
        sag={
          izinVarMi(ben, "hareket.goruntule") &&
          u._count.hareketler > 0 && (
            <Link href={`/hareketler?q=${encodeURIComponent(u.urunNo)}`} className="text-sm font-medium text-marka-700 hover:underline">
              Tümünü gör / dışa aktar →
            </Link>
          )
        }
      >
        {u.hareketler.length === 0 ? (
          <p className="text-slate-500">Bu ürünün henüz stok hareketi yok.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {u.hareketler.map((h) => {
              const artis = h.miktar.gt(0) && h.tur !== "CIKIS";
              return (
                <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <Rozet renk={h.tur === "GIRIS" ? "yesil" : h.tur === "CIKIS" ? "sari" : "mavi"}>{HAREKET_TURU_ADLARI[h.tur]}</Rozet>
                  <span className={`font-semibold tabular-nums ${artis ? "text-emerald-700" : "text-amber-700"}`}>
                    {artis ? "+" : "−"}
                    {sayiBicimle(h.miktar.abs())} {u.birim.kisaltma}
                  </span>
                  <span className="text-sm text-slate-500 tabular-nums">
                    {sayiBicimle(h.oncekiStok)} → {sayiBicimle(h.sonrakiStok)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{h.aciklama}</span>
                  <span className="text-sm text-slate-500">
                    {h.kullanici.adSoyad} · {tarihSaatBicimle(h.tarih)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Kart>
    </div>
  );
}
