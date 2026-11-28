"use client";
import Link from "next/link";
import { useActionState, type KeyboardEvent } from "react";
import { Alan, girdiSinifi, SecimAlani } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { dugmeSinifi, GonderDugmesi } from "@/components/ui/Dugme";
import { useFormDogrulama } from "@/lib/useFormDogrulama";
import { urunEkleSemasi, urunGuncelleSemasi } from "@/lib/validasyon/urun";
import { urunEkle, urunGuncelle } from "./actions";

type Secenek = { id: string; ad: string };
type BirimSecenegi = Secenek & { kisaltma: string; ondalikIzinli: boolean };

type Props = {
  kategoriler: Secenek[];
  birimler: BirimSecenegi[];
  /** Düzenleme modunda mevcut değerler */
  urun?: { id: string; urunNo: string; barkod: string; ad: string; aciklama: string; kategoriId: string; birimId: string; minStok: string };
};

// USB barkod okuyucu okuttuktan sonra Enter gönderir; formun erken gönderilmesini engelle,
// imleci sonraki alana taşı.
function entereGonderme(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const form = e.currentTarget.form;
  if (!form) return;
  const alanlar = Array.from(form.elements).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && !el.hasAttribute("disabled") && (el as HTMLInputElement).type !== "hidden",
  );
  alanlar[alanlar.indexOf(e.currentTarget) + 1]?.focus();
}

export function UrunFormu({ kategoriler, birimler, urun }: Props) {
  const duzenleme = !!urun;
  const [sunucu, eylem] = useActionState(duzenleme ? urunGuncelle : urunEkle, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(duzenleme ? urunGuncelleSemasi : urunEkleSemasi, sunucu);
  const d = sunucu?.degerler ?? urun;

  return (
    <form action={eylem} onSubmit={onSubmit} noValidate className="space-y-5">
      <Bildirim durum={durum} />
      {urun && <input type="hidden" name="id" value={urun.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Alan
          etiket="Ürün no"
          ad="urunNo"
          required
          defaultValue={d?.urunNo}
          hatalar={hatalar.urunNo}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onKeyDown={entereGonderme}
          autoFocus={!duzenleme}
        />
        <Alan
          etiket="Barkod (isteğe bağlı)"
          ad="barkod"
          defaultValue={d?.barkod}
          hatalar={hatalar.barkod}
          autoComplete="off"
          spellCheck={false}
          onKeyDown={entereGonderme}
          ipucu="Alana tıklayıp barkod okuyucuyla okutabilirsiniz."
        />
      </div>

      <Alan etiket="Ürün adı" ad="ad" required defaultValue={d?.ad} hatalar={hatalar.ad} />

      <div className="space-y-1.5">
        <label htmlFor="alan-aciklama" className="block text-sm font-medium text-slate-700">
          Açıklama (isteğe bağlı)
        </label>
        <textarea id="alan-aciklama" name="aciklama" rows={3} defaultValue={d?.aciklama} className={girdiSinifi} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SecimAlani etiket="Kategori" ad="kategoriId" defaultValue={d?.kategoriId ?? ""} hatalar={hatalar.kategoriId}>
          <option value="">— Kategorisiz —</option>
          {kategoriler.map((k) => (
            <option key={k.id} value={k.id}>
              {k.ad}
            </option>
          ))}
        </SecimAlani>
        <SecimAlani etiket="Birim" ad="birimId" required defaultValue={d?.birimId ?? birimler[0]?.id} hatalar={hatalar.birimId}>
          {birimler.map((b) => (
            <option key={b.id} value={b.id}>
              {b.ad} ({b.kisaltma}){b.ondalikIzinli ? "" : " – tam sayı"}
            </option>
          ))}
        </SecimAlani>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Alan
          etiket="Minimum stok seviyesi"
          ad="minStok"
          inputMode="decimal"
          defaultValue={d?.minStok ?? "0"}
          hatalar={hatalar.minStok}
          ipucu="Stok bunun altına düşünce ürün kırmızı işaretlenir."
        />
        {!duzenleme && (
          <Alan
            etiket="Açılış stoğu"
            ad="acilisStogu"
            inputMode="decimal"
            defaultValue={sunucu?.degerler?.acilisStogu ?? "0"}
            hatalar={hatalar.acilisStogu}
            ipucu="Şu an elde olan miktar. “Açılış stoğu” açıklamalı bir giriş hareketi olarak kaydedilir."
          />
        )}
      </div>

      {duzenleme && (
        <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Mevcut stok buradan değiştirilemez. Stok yalnızca giriş/çıkış hareketleriyle veya sayım düzeltmesiyle değişir.
        </p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">
        <GonderDugmesi>{duzenleme ? "Değişiklikleri kaydet" : "Ürünü kaydet"}</GonderDugmesi>
        <Link href={urun ? `/urunler/${urun.id}` : "/urunler"} className={dugmeSinifi("hayalet")}>
          Vazgeç
        </Link>
      </div>
    </form>
  );
}
