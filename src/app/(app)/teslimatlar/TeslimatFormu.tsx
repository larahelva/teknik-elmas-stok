"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { AlanHatasi, girdiSinifi } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { Dugme } from "@/components/ui/Dugme";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { sayiBicimle } from "@/lib/format";
import { teslimatSemasi } from "@/lib/validasyon/teslimat";
import { teslimatKaydet, teslimatUrunAra } from "./actions";

type UrunSecimi = { id: string; urunNo: string; ad: string; mevcutStok: string; birim: string; ondalikIzinli: boolean };
type Kalem = { anahtar: number; urun: UrunSecimi | null; miktar: string };

export type TeslimatFormVerisi = {
  id?: string;
  musteriAdi: string;
  teslimTarihi: string;
  durum: "PLANLANDI" | "HAZIRLANIYOR";
  not: string;
  kalemler: { urun: UrunSecimi; miktar: string }[];
};

let sayac = 0;
const yeniKalem = (): Kalem => ({ anahtar: ++sayac, urun: null, miktar: "1" });

export function TeslimatFormu({ baslangic }: { baslangic: TeslimatFormVerisi }) {
  const [musteriAdi, setMusteriAdi] = useState(baslangic.musteriAdi);
  const [teslimTarihi, setTeslimTarihi] = useState(baslangic.teslimTarihi);
  const [durum, setDurum] = useState(baslangic.durum);
  const [not, setNot] = useState(baslangic.not);
  const [kalemler, setKalemler] = useState<Kalem[]>(() =>
    baslangic.kalemler.length ? baslangic.kalemler.map((k) => ({ anahtar: ++sayac, urun: k.urun, miktar: k.miktar.replace(".", ",") })) : [yeniKalem()],
  );
  const [hata, setHata] = useState<string>();
  const [alanHatalari, setAlanHatalari] = useState<Record<string, string>>({});
  const [kaydediliyor, baslat] = useTransition();

  function kalemGuncelle(anahtar: number, d: Partial<Kalem>) {
    setKalemler((ks) => ks.map((k) => (k.anahtar === anahtar ? { ...k, ...d } : k)));
  }

  function gonder() {
    const girdi = {
      id: baslangic.id,
      musteriAdi,
      teslimTarihi,
      durum,
      not,
      kalemler: kalemler.filter((k) => k.urun || k.miktar.trim() !== "1").map((k) => ({ urunId: k.urun?.id ?? "", miktar: k.miktar })),
    };
    // İstemci tarafı doğrulama (sunucu yine kontrol eder)
    const s = teslimatSemasi.safeParse(girdi);
    if (!s.success) {
      const h: Record<string, string> = {};
      for (const i of s.error.issues) h[i.path.join(".")] ??= i.message;
      setAlanHatalari(h);
      setHata("Lütfen işaretli alanları düzeltin.");
      return;
    }
    setHata(undefined);
    setAlanHatalari({});
    baslat(async () => {
      const r = await teslimatKaydet(girdi);
      // Başarılıysa sunucu yönlendirir; buraya yalnızca hata dönerse gelinir
      if (r?.hata) {
        setHata(r.hata);
        setAlanHatalari(r.alanHatalari ?? {});
      }
    });
  }

  // Doğrulamada kalem indeksleri, boş satırlar ayıklandıktan sonraki sıraya göredir
  const doluIndeks = new Map<number, number>();
  kalemler.filter((k) => k.urun || k.miktar.trim() !== "1").forEach((k, i) => doluIndeks.set(k.anahtar, i));
  const kalemHatasi = (k: Kalem, alan: "urunId" | "miktar") => {
    const i = doluIndeks.get(k.anahtar);
    return i === undefined ? undefined : alanHatalari[`kalemler.${i}.${alan}`];
  };

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        gonder();
      }}
    >
      <Bildirim durum={hata ? { hata: alanHatalari.kalemler ?? hata } : undefined} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="musteriAdi" className="block text-sm font-medium text-slate-700">
            Müşteri / firma adı
          </label>
          <input id="musteriAdi" value={musteriAdi} onChange={(e) => setMusteriAdi(e.target.value)} className={girdiSinifi} aria-invalid={!!alanHatalari.musteriAdi} autoFocus={!baslangic.id} />
          <AlanHatasi hatalar={alanHatalari.musteriAdi ? [alanHatalari.musteriAdi] : undefined} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="teslimTarihi" className="block text-sm font-medium text-slate-700">
            Teslim tarihi
          </label>
          <input id="teslimTarihi" type="date" value={teslimTarihi} onChange={(e) => setTeslimTarihi(e.target.value)} className={girdiSinifi} aria-invalid={!!alanHatalari.teslimTarihi} />
          <AlanHatasi hatalar={alanHatalari.teslimTarihi ? [alanHatalari.teslimTarihi] : undefined} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="durum" className="block text-sm font-medium text-slate-700">
            Durum
          </label>
          <select id="durum" value={durum} onChange={(e) => setDurum(e.target.value as TeslimatFormVerisi["durum"])} className={girdiSinifi}>
            <option value="PLANLANDI">Planlandı</option>
            <option value="HAZIRLANIYOR">Hazırlanıyor</option>
          </select>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-base font-semibold text-slate-900">Ürün kalemleri</legend>
        {kalemler.map((k, sira) => (
          <KalemSatiri
            key={k.anahtar}
            sira={sira + 1}
            kalem={k}
            urunHatasi={kalemHatasi(k, "urunId")}
            miktarHatasi={kalemHatasi(k, "miktar")}
            onDegis={(d) => kalemGuncelle(k.anahtar, d)}
            onSil={kalemler.length > 1 ? () => setKalemler((ks) => ks.filter((x) => x.anahtar !== k.anahtar)) : undefined}
          />
        ))}
        <Dugme varyant="ikincil" onClick={() => setKalemler((ks) => [...ks, yeniKalem()])}>
          + Kalem ekle
        </Dugme>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor="not" className="block text-sm font-medium text-slate-700">
          Not (isteğe bağlı)
        </label>
        <textarea id="not" rows={3} value={not} onChange={(e) => setNot(e.target.value)} className={girdiSinifi} />
      </div>

      <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">
        <button type="submit" disabled={kaydediliyor} className={dugmeSinifi("birincil")}>
          {kaydediliyor ? "Kaydediliyor…" : baslangic.id ? "Değişiklikleri kaydet" : "Teslimatı kaydet"}
        </button>
        <Link href={baslangic.id ? `/teslimatlar/${baslangic.id}` : "/teslimatlar"} className={dugmeSinifi("hayalet")}>
          Vazgeç
        </Link>
      </div>
    </form>
  );
}

function KalemSatiri({
  sira,
  kalem,
  urunHatasi,
  miktarHatasi,
  onDegis,
  onSil,
}: {
  sira: number;
  kalem: Kalem;
  urunHatasi?: string;
  miktarHatasi?: string;
  onDegis: (d: Partial<Kalem>) => void;
  onSil?: () => void;
}) {
  const [arama, setArama] = useState("");
  const [oneriler, setOneriler] = useState<UrunSecimi[]>([]);
  const aramaNo = useRef(0);

  function ara(q: string) {
    setArama(q);
    const no = ++aramaNo.current;
    if (q.trim().length < 2) return setOneriler([]);
    setTimeout(async () => {
      if (no !== aramaNo.current) return;
      const r = await teslimatUrunAra(q);
      if (no === aramaNo.current) setOneriler(r);
    }, 150);
  }

  const yetersiz = kalem.urun && Number(kalem.miktar.replace(/\./g, "").replace(",", ".")) > Number(kalem.urun.mevcutStok);

  return (
    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start gap-3">
        <span className="mt-2.5 w-6 text-sm font-semibold text-slate-400">{sira}.</span>
        <div className="relative min-w-0 flex-1 basis-60">
          {kalem.urun ? (
            <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-300">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{kalem.urun.ad}</p>
                <p className="text-xs text-slate-500">
                  <span className="font-mono">{kalem.urun.urunNo}</span> · Stok: {sayiBicimle(kalem.urun.mevcutStok)} {kalem.urun.birim}
                </p>
              </div>
              <button type="button" onClick={() => onDegis({ urun: null })} className="text-sm font-medium text-marka-700 hover:underline">
                Değiştir
              </button>
            </div>
          ) : (
            <>
              <label className="sr-only" htmlFor={`urun-${kalem.anahtar}`}>
                {sira}. kalem ürünü
              </label>
              <input
                id={`urun-${kalem.anahtar}`}
                value={arama}
                onChange={(e) => ara(e.target.value)}
                onBlur={() => setTimeout(() => setOneriler([]), 150)}
                placeholder="Ürün ara (ad, ürün no, barkod)"
                autoComplete="off"
                className={girdiSinifi}
                aria-invalid={!!urunHatasi}
              />
              {oneriler.length > 0 && (
                <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200">
                  {oneriler.map((o) => (
                    <li key={o.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onDegis({ urun: o });
                          setArama("");
                          setOneriler([]);
                        }}
                        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-slate-50"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{o.ad}</span>
                          <span className="block font-mono text-xs text-slate-500">{o.urunNo}</span>
                        </span>
                        <span className="text-sm whitespace-nowrap text-slate-600">
                          {sayiBicimle(o.mevcutStok)} {o.birim}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          <AlanHatasi hatalar={urunHatasi ? [urunHatasi] : undefined} />
        </div>
        <div className="w-32">
          <label className="sr-only" htmlFor={`miktar-${kalem.anahtar}`}>
            {sira}. kalem miktarı
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id={`miktar-${kalem.anahtar}`}
              value={kalem.miktar}
              onChange={(e) => onDegis({ miktar: e.target.value })}
              inputMode="decimal"
              className={`${girdiSinifi} text-right tabular-nums`}
              aria-invalid={!!miktarHatasi}
            />
            <span className="text-sm text-slate-500">{kalem.urun?.birim ?? ""}</span>
          </div>
          <AlanHatasi hatalar={miktarHatasi ? [miktarHatasi] : undefined} />
        </div>
        {onSil && (
          <button type="button" onClick={onSil} className="mt-1.5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700" aria-label={`${sira}. kalemi sil`}>
            ✕
          </button>
        )}
      </div>
      {yetersiz && <p className="mt-2 ml-9 text-sm font-medium text-amber-700">Şu anki stok bu miktar için yetmiyor; üretim gerekecek.</p>}
    </div>
  );
}
