"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { KameraOkuyucu } from "@/components/barkod/KameraOkuyucu";
import { Ikon } from "@/components/kabuk/Ikon";
import { HAREKET_TURU_ADLARI } from "@/lib/etiketler";
import { sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import { miktarCoz } from "@/lib/miktar";
import { miktarAdim, onizlemeStok } from "@/lib/miktarIslem";
import { useBarkodOkuyucu, type OkutmaBilgisi } from "@/lib/useBarkodOkuyucu";
import { hareketYap, urunAra, urunBul } from "./actions";
import type { SeciliUrun, SonHareket } from "./tipler";

type Tur = "GIRIS" | "CIKIS" | "SAYIM_DUZELTME";

const HAZIR_ACIKLAMALAR: Record<Tur, string[]> = {
  GIRIS: ["Üretimden geldi", "Satın alma", "İade"],
  CIKIS: ["Siparişe gönderildi", "Üretimde kullanıldı", "Fire"],
  SAYIM_DUZELTME: ["Dönem sonu sayımı", "Kontrol sayımı"],
};

const TUR_RENK: Record<Tur, { secili: string; dugme: string }> = {
  GIRIS: { secili: "bg-emerald-600 text-white ring-emerald-600", dugme: "bg-emerald-600 hover:bg-emerald-700" },
  CIKIS: { secili: "bg-amber-500 text-white ring-amber-500", dugme: "bg-amber-600 hover:bg-amber-700" },
  SAYIM_DUZELTME: { secili: "bg-sky-600 text-white ring-sky-600", dugme: "bg-sky-700 hover:bg-sky-800" },
};

type Props = {
  sayimIzni: boolean;
  baslangicUrunu: SeciliUrun | null;
  sonHareketler: SonHareket[];
};

export function StokEkrani({ sayimIzni, baslangicUrunu, sonHareketler: ilkHareketler }: Props) {
  const [kod, setKod] = useState("");
  const [oneriler, setOneriler] = useState<SeciliUrun[]>([]);
  const [vurgulu, setVurgulu] = useState(-1);
  const [urun, setUrun] = useState<SeciliUrun | null>(baslangicUrunu);
  const [tur, setTur] = useState<Tur>("CIKIS");
  const [miktar, setMiktar] = useState("1");
  const [aciklama, setAciklama] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [basari, setBasari] = useState<SonHareket | null>(null);
  const [hareketler, setHareketler] = useState(ilkHareketler);
  const [kamera, setKamera] = useState(false);
  const [araniyor, baslatArama] = useTransition();
  const [kaydediliyor, baslatKayit] = useTransition();

  const kodRef = useRef<HTMLInputElement>(null);
  const miktarRef = useRef<HTMLInputElement>(null);
  const aramaNo = useRef(0);

  // Ürün seçilince imleç miktar alanına; ürün yokken (sayfa açılışı, kayıt sonrası)
  // barkod alanına – böylece USB okuyucu hemen kullanılabilir.
  const seciliId = urun?.id;
  useEffect(() => {
    if (seciliId) miktarRef.current?.select();
    else kodRef.current?.focus();
  }, [seciliId]);

  const urunSec = useCallback((u: SeciliUrun) => {
    setUrun(u);
    setMiktar("1");
    setAciklama("");
    setKod("");
    setOneriler([]);
    setVurgulu(-1);
    setHata(null);
  }, []);

  const kodlaBul = useCallback(
    (k: string) => {
      const temiz = k.trim();
      if (!temiz) return;
      baslatArama(async () => {
        const r = await urunBul(temiz);
        if ("urun" in r) urunSec(r.urun);
        else {
          setHata(r.hata);
          setKod(temiz);
          requestAnimationFrame(() => kodRef.current?.select());
        }
      });
    },
    [urunSec],
  );

  // Miktar ya da açıklama alanına odaklıyken yapılan USB okutmayı yakala
  useBarkodOkuyucu(
    useCallback(
      ({ kod: okunan, hedef, oncekiDeger }: OkutmaBilgisi) => {
        // Okuyucunun bu alana yazdığı karakterleri geri al
        if (hedef === miktarRef.current) setMiktar(oncekiDeger);
        else if (hedef?.name === "aciklama") setAciklama(oncekiDeger);
        kodlaBul(okunan);
      },
      [kodlaBul],
    ),
    !kamera,
  );

  function kodDegisti(deger: string) {
    setKod(deger);
    setHata(null);
    setVurgulu(-1);
    const no = ++aramaNo.current;
    if (deger.trim().length < 2) {
      setOneriler([]);
      return;
    }
    // Yazarken otomatik tamamlama (eski yanıtlar yok sayılır)
    setTimeout(async () => {
      if (no !== aramaNo.current) return;
      const sonuc = await urunAra(deger);
      if (no === aramaNo.current) setOneriler(sonuc);
    }, 150);
  }

  function kodTusu(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && oneriler.length) {
      e.preventDefault();
      setVurgulu((v) => (v + 1) % oneriler.length);
    } else if (e.key === "ArrowUp" && oneriler.length) {
      e.preventDefault();
      setVurgulu((v) => (v <= 0 ? oneriler.length - 1 : v - 1));
    } else if (e.key === "Escape") {
      setOneriler([]);
      setVurgulu(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      aramaNo.current++; // bekleyen otomatik tamamlamayı iptal et
      if (vurgulu >= 0 && oneriler[vurgulu]) urunSec(oneriler[vurgulu]);
      else kodlaBul(kod);
    }
  }

  function temizle() {
    setUrun(null);
    setHata(null);
  }

  const onizleme = urun ? onizlemeStok(urun.mevcutStok, miktar, tur) : null;
  const miktarSonuc = miktarCoz(miktar);
  const miktarHatasi = !miktarSonuc.ok
    ? miktarSonuc.hata
    : miktarSonuc.deger.startsWith("-")
      ? "Miktar eksi olamaz."
      : tur !== "SAYIM_DUZELTME" && Number(miktarSonuc.deger) === 0
        ? "Miktar sıfırdan büyük olmalı."
        : urun && !urun.ondalikIzinli && miktarSonuc.deger.includes(".")
          ? `${urun.birimAd} biriminde ondalık girilemez.`
          : null;
  const yetersiz = onizleme !== null && onizleme < 0;
  const kaydedilebilir = !!urun && !miktarHatasi && !yetersiz && !kaydediliyor;

  function kaydet() {
    if (!urun || !kaydedilebilir) return;
    baslatKayit(async () => {
      const r = await hareketYap({ urunId: urun.id, tur, miktar, aciklama });
      if (!r.ok) {
        setHata(r.hata);
        // Stok başkası tarafından değişmiş olabilir: güncel stoğu yeniden al
        const g = await urunBul(urun.barkod ?? urun.urunNo);
        if ("urun" in g) setUrun(g.urun);
        return;
      }
      setBasari(r.hareket);
      setHareketler((h) => [r.hareket, ...h].slice(0, 5));
      // Bir sonraki okutma için hazır
      setUrun(null);
      setMiktar("1");
      setAciklama("");
      setHata(null);
      navigator.vibrate?.(40);
    });
  }

  const miktarEtiketi = tur === "SAYIM_DUZELTME" ? "Sayılan gerçek miktar" : tur === "GIRIS" ? "Giriş miktarı" : "Çıkış miktarı";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Başarı bildirimi */}
      <div aria-live="polite">
        {basari && !urun && (
          <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-900 ring-1 ring-emerald-200">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">✓</span>
            <div className="min-w-0">
              <p className="font-semibold">
                {HAREKET_TURU_ADLARI[basari.tur]} kaydedildi: {basari.urunAd}
              </p>
              <p className="text-sm">
                Stok {sayiBicimle(basari.oncekiStok)} → <strong>{sayiBicimle(basari.sonrakiStok)}</strong> {basari.birimKisaltma}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Ürün seçimi */}
      <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <label htmlFor="barkod" className="mb-1.5 block text-sm font-medium text-slate-700">
          {urun ? "Başka ürün okut" : "Barkod okutun veya ürün no yazın"}
        </label>
        <div className="relative flex gap-2" data-barkod-alani>
          <div className="relative flex-1">
            <input
              ref={kodRef}
              id="barkod"
              value={kod}
              onChange={(e) => kodDegisti(e.target.value)}
              onKeyDown={kodTusu}
              onBlur={() => setTimeout(() => setOneriler([]), 150)}
              placeholder="Barkod / ürün no / ürün adı"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="search"
              role="combobox"
              aria-expanded={oneriler.length > 0}
              aria-controls="oneri-listesi"
              aria-activedescendant={vurgulu >= 0 ? `oneri-${vurgulu}` : undefined}
              aria-invalid={!!hata && !urun}
              className="block h-14 w-full rounded-xl border-0 bg-slate-50 px-4 font-mono text-lg ring-1 ring-inset ring-slate-300 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-marka-600"
            />
            {araniyor && <span className="absolute top-1/2 right-4 -translate-y-1/2 text-sm text-slate-500">Aranıyor…</span>}
            {oneriler.length > 0 && (
              <ul id="oneri-listesi" role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200">
                {oneriler.map((o, i) => (
                  <li
                    key={o.id}
                    id={`oneri-${i}`}
                    role="option"
                    aria-selected={i === vurgulu}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      urunSec(o);
                    }}
                    className="flex cursor-pointer items-center gap-3 px-4 py-2.5 aria-selected:bg-marka-50 hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{o.ad}</p>
                      <p className="truncate font-mono text-sm text-slate-500">
                        {o.urunNo}
                        {o.barkod && ` · ${o.barkod}`}
                      </p>
                    </div>
                    <span className="text-sm whitespace-nowrap text-slate-600 tabular-nums">
                      {sayiBicimle(o.mevcutStok)} {o.birimKisaltma}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => setKamera(true)}
            className="flex h-14 shrink-0 items-center gap-2 rounded-xl bg-marka-700 px-4 font-semibold text-white hover:bg-marka-800"
            aria-label="Kamerayla okut"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8" />
            </svg>
            <span className="hidden sm:inline">Kamera</span>
          </button>
        </div>
        {hata && !urun && (
          <p role="alert" className="mt-2 font-medium text-red-700">
            {hata}
          </p>
        )}
      </section>

      {/* Seçili ürün ve hareket formu */}
      {urun ? (
        <section className="space-y-5 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl leading-tight font-bold text-slate-900">{urun.ad}</h2>
              <p className="mt-1 font-mono text-slate-500">
                {urun.urunNo}
                {urun.barkod && ` · ${urun.barkod}`}
              </p>
            </div>
            <button type="button" onClick={temizle} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Ürün seçimini kaldır">
              <Ikon ad="kapat" className="size-6" />
            </button>
          </div>

          <div className={`rounded-xl p-4 ${Number(urun.mevcutStok) < Number(urun.minStok) ? "bg-red-50 ring-1 ring-red-200" : "bg-slate-50"}`}>
            <p className="text-sm font-medium text-slate-500">Mevcut stok</p>
            <p className="text-5xl font-bold tracking-tight text-slate-900 tabular-nums">
              {sayiBicimle(urun.mevcutStok)} <span className="text-2xl font-semibold text-slate-500">{urun.birimAd.toLocaleLowerCase("tr-TR")}</span>
            </p>
            {Number(urun.mevcutStok) < Number(urun.minStok) && (
              <p className="mt-1 text-sm font-semibold text-red-700">Kritik seviyenin altında (min. {sayiBicimle(urun.minStok)})</p>
            )}
          </div>

          {/* İşlem türü */}
          <div role="radiogroup" aria-label="İşlem türü" className={`grid gap-2 ${sayimIzni ? "grid-cols-3" : "grid-cols-2"}`}>
            {(["GIRIS", "CIKIS", ...(sayimIzni ? (["SAYIM_DUZELTME"] as const) : [])] as Tur[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tur === t}
                onClick={() => {
                  setTur(t);
                  setHata(null);
                  if (t === "SAYIM_DUZELTME") setMiktar(urun.mevcutStok.replace(".", ","));
                  else if (tur === "SAYIM_DUZELTME") setMiktar("1");
                }}
                className={`h-14 rounded-xl text-lg font-bold ring-2 transition-colors ${tur === t ? TUR_RENK[t].secili : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"}`}
              >
                {t === "GIRIS" ? "↓ Giriş" : t === "CIKIS" ? "↑ Çıkış" : "Sayım"}
              </button>
            ))}
          </div>

          {/* Miktar */}
          <div>
            <label htmlFor="miktar" className="mb-1.5 block text-sm font-medium text-slate-700">
              {miktarEtiketi} ({urun.birimKisaltma})
            </label>
            <div className="flex items-stretch gap-2">
              <button
                type="button"
                onClick={() => setMiktar((m) => miktarAdim(m, -1))}
                className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-4xl font-bold text-slate-700 select-none hover:bg-slate-200 active:bg-slate-300"
                aria-label="Bir azalt"
              >
                −
              </button>
              <input
                ref={miktarRef}
                id="miktar"
                value={miktar}
                onChange={(e) => {
                  setMiktar(e.target.value);
                  setHata(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    kaydet();
                  }
                }}
                onFocus={(e) => e.target.select()}
                inputMode="decimal"
                autoComplete="off"
                aria-invalid={!!miktarHatasi || yetersiz}
                aria-describedby="miktar-bilgi"
                className="h-16 min-w-0 flex-1 rounded-xl border-0 text-center text-3xl font-bold tabular-nums ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marka-600 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-red-500"
              />
              <button
                type="button"
                onClick={() => setMiktar((m) => miktarAdim(m, 1))}
                className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-4xl font-bold text-slate-700 select-none hover:bg-slate-200 active:bg-slate-300"
                aria-label="Bir artır"
              >
                +
              </button>
            </div>
            <div id="miktar-bilgi" className="mt-2 min-h-6" aria-live="polite">
              {miktarHatasi ? (
                <p className="font-medium text-red-700">{miktarHatasi}</p>
              ) : yetersiz ? (
                <p className="font-semibold text-red-700">
                  Yetersiz stok! En fazla {sayiBicimle(urun.mevcutStok)} {urun.birimKisaltma} çıkış yapılabilir.
                </p>
              ) : onizleme !== null ? (
                <p className="text-slate-600">
                  Kayıttan sonra stok:{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {sayiBicimle(urun.mevcutStok)} → {sayiBicimle(onizleme)} {urun.birimKisaltma}
                  </strong>
                </p>
              ) : null}
            </div>
          </div>

          {/* Açıklama */}
          <div>
            <label htmlFor="aciklama" className="mb-1.5 block text-sm font-medium text-slate-700">
              Açıklama (isteğe bağlı)
            </label>
            <input
              id="aciklama"
              name="aciklama"
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  kaydet();
                }
              }}
              maxLength={300}
              placeholder="örn. X siparişine gönderildi"
              className="block h-12 w-full rounded-xl border-0 px-4 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marka-600"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {HAZIR_ACIKLAMALAR[tur].map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAciklama(a)}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {hata && (
            <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 font-medium text-red-800 ring-1 ring-red-200">
              {hata}
            </p>
          )}

          <button
            type="button"
            onClick={kaydet}
            disabled={!kaydedilebilir}
            className={`sticky bottom-3 h-16 w-full rounded-xl text-xl font-bold text-white shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:static sm:shadow-none ${TUR_RENK[tur].dugme}`}
          >
            {kaydediliyor ? "Kaydediliyor…" : tur === "GIRIS" ? "Girişi kaydet" : tur === "CIKIS" ? "Çıkışı kaydet" : "Sayımı kaydet"}
          </button>
        </section>
      ) : (
        <p className="rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-slate-500">
          USB okuyucuyla barkodu okutun, <strong>Kamera</strong> düğmesiyle tarayın veya ürün no yazıp Enter&apos;a basın.
        </p>
      )}

      {/* Son işlemlerim */}
      {hareketler.length > 0 && (
        <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h2 className="mb-2 font-semibold text-slate-900">Son işlemlerim</h2>
          <ul className="divide-y divide-slate-100">
            {hareketler.map((h) => {
              const artis = Number(h.miktar) > 0 && h.tur !== "CIKIS";
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={`w-20 shrink-0 text-right font-bold tabular-nums ${artis ? "text-emerald-700" : "text-amber-700"}`}
                    title={HAREKET_TURU_ADLARI[h.tur]}
                  >
                    {artis ? "+" : "−"}
                    {sayiBicimle(Math.abs(Number(h.miktar)))}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{h.urunAd}</p>
                    <p className="truncate text-sm text-slate-500">
                      {HAREKET_TURU_ADLARI[h.tur]} · {sayiBicimle(h.oncekiStok)} → {sayiBicimle(h.sonrakiStok)} {h.birimKisaltma}
                      {h.aciklama && ` · ${h.aciklama}`}
                    </p>
                  </div>
                  <span className="hidden text-sm text-slate-500 sm:inline">{tarihSaatBicimle(h.tarih)}</span>
                </li>
              );
            })}
          </ul>
          <Link href="/urunler" className="mt-2 inline-block text-sm font-medium text-marka-700 hover:underline">
            Ürünlere git →
          </Link>
        </section>
      )}

      {kamera && (
        <KameraOkuyucu
          onKapat={() => {
            setKamera(false);
            requestAnimationFrame(() => kodRef.current?.focus());
          }}
          onSonuc={(k) => {
            setKamera(false);
            kodlaBul(k);
          }}
        />
      )}
    </div>
  );
}
