"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { AlanHatasi, girdiSinifi } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { Dugme, GonderDugmesi } from "@/components/ui/Dugme";
import type { FormDurumu } from "@/lib/formDurumu";
import { useFormDogrulama } from "@/lib/useFormDogrulama";
import { birimSemasi, kategoriSemasi } from "@/lib/validasyon/urun";
import { birimKaydet, birimSil, kategoriKaydet, kategoriSil } from "./actions";

/** Satır içi düzenleme: başarılı kayıttan sonra kendiliğinden kapanır. */
function useDuzenlemeModu(kayit: FormDurumu | undefined) {
  const [acilis, setAcilis] = useState<number | null>(null);
  const acik = acilis !== null && !(kayit?.basarili && (kayit.zaman ?? 0) > acilis);
  return { acik, ac: () => setAcilis(Date.now()), kapat: () => setAcilis(null) };
}

function useBasariliysaSifirla(durum: FormDurumu | undefined) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (durum?.basarili) ref.current?.reset();
  }, [durum]);
  return ref;
}

export function YeniKategoriFormu() {
  const [sunucu, eylem] = useActionState(kategoriKaydet, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(kategoriSemasi, sunucu);
  const ref = useBasariliysaSifirla(sunucu);
  return (
    <form ref={ref} action={eylem} onSubmit={onSubmit} noValidate className="space-y-2">
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="yeni-kategori">
          Yeni kategori adı
        </label>
        <input id="yeni-kategori" name="ad" placeholder="Yeni kategori adı" className={girdiSinifi} aria-invalid={!!hatalar.ad} />
        <GonderDugmesi bekleme="…">Ekle</GonderDugmesi>
      </div>
      <AlanHatasi hatalar={hatalar.ad} />
      {!hatalar.ad && <Bildirim durum={durum} />}
    </form>
  );
}

export function KategoriSatiri({ kategori: k }: { kategori: { id: string; ad: string; urunSayisi: number } }) {
  const [kayit, kaydetEylemi] = useActionState(kategoriKaydet, undefined);
  const [silme, silEylemi] = useActionState(kategoriSil, undefined);
  const { onSubmit, hatalar } = useFormDogrulama(kategoriSemasi, kayit);
  const { acik: duzenle, ac, kapat } = useDuzenlemeModu(kayit);

  return (
    <li className="py-3">
      {duzenle ? (
        <form action={kaydetEylemi} onSubmit={onSubmit} noValidate className="space-y-2">
          <input type="hidden" name="id" value={k.id} />
          <div className="flex gap-2">
            <input name="ad" defaultValue={k.ad} aria-label="Kategori adı" className={girdiSinifi} autoFocus />
            <GonderDugmesi boyut="normal" bekleme="…">
              Kaydet
            </GonderDugmesi>
            <Dugme varyant="hayalet" onClick={kapat}>
              Vazgeç
            </Dugme>
          </div>
          <AlanHatasi hatalar={hatalar.ad} />
          {kayit?.hata && <Bildirim durum={kayit} />}
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{k.ad}</p>
            <p className="text-sm text-slate-500">{k.urunSayisi} ürün</p>
          </div>
          <Dugme varyant="hayalet" boyut="kucuk" onClick={ac}>
            Düzenle
          </Dugme>
          <form
            action={silEylemi}
            onSubmit={(e) => {
              if (!confirm(`"${k.ad}" kategorisi silinsin mi?`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={k.id} />
            <GonderDugmesi varyant="hayalet" boyut="kucuk" bekleme="…" className="text-red-700 hover:bg-red-50">
              Sil
            </GonderDugmesi>
          </form>
        </div>
      )}
      {silme?.hata && (
        <div className="mt-2">
          <Bildirim durum={silme} />
        </div>
      )}
    </li>
  );
}

function BirimAlanlari({ b, hatalar, idOnek }: { b?: { ad: string; kisaltma: string; ondalikIzinli: boolean }; hatalar: Record<string, string[] | undefined>; idOnek: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_7rem_auto] sm:items-start">
      <div>
        <label className="sr-only" htmlFor={`${idOnek}-ad`}>
          Birim adı
        </label>
        <input id={`${idOnek}-ad`} name="ad" defaultValue={b?.ad} placeholder="Birim adı (örn. Kilogram)" className={girdiSinifi} aria-invalid={!!hatalar.ad} />
        <AlanHatasi hatalar={hatalar.ad} />
      </div>
      <div>
        <label className="sr-only" htmlFor={`${idOnek}-kisaltma`}>
          Kısaltma
        </label>
        <input id={`${idOnek}-kisaltma`} name="kisaltma" defaultValue={b?.kisaltma} placeholder="Kısaltma" className={girdiSinifi} aria-invalid={!!hatalar.kisaltma} />
        <AlanHatasi hatalar={hatalar.kisaltma} />
      </div>
      <label className="flex h-11 items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="ondalikIzinli" defaultChecked={b?.ondalikIzinli} className="size-5 rounded accent-marka-700" />
        Ondalık
      </label>
    </div>
  );
}

export function YeniBirimFormu() {
  const [sunucu, eylem] = useActionState(birimKaydet, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(birimSemasi, sunucu);
  const ref = useBasariliysaSifirla(sunucu);
  return (
    <form ref={ref} action={eylem} onSubmit={onSubmit} noValidate className="space-y-2">
      <BirimAlanlari hatalar={hatalar} idOnek="yeni-birim" />
      <GonderDugmesi bekleme="…">Birim ekle</GonderDugmesi>
      {!durum?.alanHatalari && <Bildirim durum={durum} />}
    </form>
  );
}

type BirimSatirVerisi = { id: string; ad: string; kisaltma: string; ondalikIzinli: boolean; urunSayisi: number };

export function BirimSatiri({ birim: b }: { birim: BirimSatirVerisi }) {
  const [kayit, kaydetEylemi] = useActionState(birimKaydet, undefined);
  const [silme, silEylemi] = useActionState(birimSil, undefined);
  const { onSubmit, hatalar } = useFormDogrulama(birimSemasi, kayit);
  const { acik: duzenle, ac, kapat } = useDuzenlemeModu(kayit);

  return (
    <li className="py-3">
      {duzenle ? (
        <form action={kaydetEylemi} onSubmit={onSubmit} noValidate className="space-y-2">
          <input type="hidden" name="id" value={b.id} />
          <BirimAlanlari b={b} hatalar={hatalar} idOnek={`birim-${b.id}`} />
          <div className="flex gap-2">
            <GonderDugmesi boyut="kucuk" bekleme="…">
              Kaydet
            </GonderDugmesi>
            <Dugme varyant="hayalet" boyut="kucuk" onClick={kapat}>
              Vazgeç
            </Dugme>
          </div>
          {kayit?.hata && !kayit.alanHatalari && <Bildirim durum={kayit} />}
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <span className="font-medium">
              {b.ad} <span className="font-normal text-slate-500">({b.kisaltma})</span>
            </span>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              {b.urunSayisi} ürün
              {b.ondalikIzinli && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">Ondalık</span>}
            </div>
          </div>
          <Dugme varyant="hayalet" boyut="kucuk" onClick={ac}>
            Düzenle
          </Dugme>
          <form
            action={silEylemi}
            onSubmit={(e) => {
              if (!confirm(`"${b.ad}" birimi silinsin mi?`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={b.id} />
            <GonderDugmesi varyant="hayalet" boyut="kucuk" bekleme="…" className="text-red-700 hover:bg-red-50">
              Sil
            </GonderDugmesi>
          </form>
        </div>
      )}
      {silme?.hata && (
        <div className="mt-2">
          <Bildirim durum={silme} />
        </div>
      )}
    </li>
  );
}
