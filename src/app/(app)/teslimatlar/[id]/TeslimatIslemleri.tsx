"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Bildirim } from "@/components/ui/Bildirim";
import { Dugme, GonderDugmesi } from "@/components/ui/Dugme";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import type { TeslimatDurumuAdi } from "@/lib/etiketler";
import { sayiBicimle } from "@/lib/format";
import { teslimatDurumDegistir, teslimatiTeslimEt, teslimatSil } from "../actions";

type CikisKalemi = { ad: string; urunNo: string; miktar: string; birim: string; mevcutStok: string };

type Props = {
  id: string;
  musteriAdi: string;
  durum: TeslimatDurumuAdi;
  durumDegistirebilir: boolean;
  yonetebilir: boolean;
  kalemler: CikisKalemi[];
};

function DurumDugmesi({ id, durum, etiket, varyant = "ikincil", onay }: { id: string; durum: TeslimatDurumuAdi; etiket: string; varyant?: "ikincil" | "tehlike"; onay?: string }) {
  const [sonuc, eylem] = useActionState(teslimatDurumDegistir, undefined);
  return (
    <form
      action={eylem}
      onSubmit={(e) => {
        if (onay && !confirm(onay)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="durum" value={durum} />
      <GonderDugmesi varyant={varyant} bekleme="…">
        {etiket}
      </GonderDugmesi>
      {sonuc?.hata && <p className="mt-1 text-sm text-red-700">{sonuc.hata}</p>}
    </form>
  );
}

export function TeslimatIslemleri({ id, musteriAdi, durum, durumDegistirebilir, yonetebilir, kalemler }: Props) {
  const [onayAcik, setOnayAcik] = useState(false);
  const [teslimSonuc, teslimEylemi] = useActionState(teslimatiTeslimEt, undefined);
  const [silSonuc, silEylemi] = useActionState(teslimatSil, undefined);
  const yetersizler = kalemler.filter((k) => Number(k.miktar) > Number(k.mevcutStok));
  const acik = durum === "PLANLANDI" || durum === "HAZIRLANIYOR";

  return (
    <div className="space-y-4">
      <Bildirim durum={teslimSonuc ?? silSonuc} />
      <div className="flex flex-wrap gap-2">
        {durumDegistirebilir && acik && (
          <button type="button" onClick={() => setOnayAcik(true)} className={dugmeSinifi("basari")}>
            ✓ Teslim edildi
          </button>
        )}
        {durumDegistirebilir && durum === "PLANLANDI" && <DurumDugmesi id={id} durum="HAZIRLANIYOR" etiket="Hazırlanıyor olarak işaretle" />}
        {durumDegistirebilir && durum === "HAZIRLANIYOR" && <DurumDugmesi id={id} durum="PLANLANDI" etiket="Planlandı'ya geri al" />}
        {durumDegistirebilir && durum === "IPTAL" && <DurumDugmesi id={id} durum="PLANLANDI" etiket="Yeniden planla" />}
        {yonetebilir && durum !== "TESLIM_EDILDI" && (
          <Link href={`/teslimatlar/${id}/duzenle`} className={dugmeSinifi("ikincil")}>
            Düzenle
          </Link>
        )}
        {durumDegistirebilir && acik && (
          <DurumDugmesi id={id} durum="IPTAL" etiket="İptal et" onay={`“${musteriAdi}” teslimatı iptal edilsin mi?`} />
        )}
        {yonetebilir && durum !== "TESLIM_EDILDI" && (
          <form
            action={silEylemi}
            onSubmit={(e) => {
              if (!confirm(`“${musteriAdi}” teslimatı kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={id} />
            <GonderDugmesi varyant="hayalet" bekleme="Siliniyor…" className="text-red-700 hover:bg-red-50">
              Sil
            </GonderDugmesi>
          </form>
        )}
      </div>

      {onayAcik && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="onay-baslik">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <h2 id="onay-baslik" className="text-lg font-bold">
              Teslim edildi olarak işaretlensin mi?
            </h2>
            <p className="mt-1 text-slate-600">Aşağıdaki ürünler için stok çıkışı yapılacak. Bu işlem geri alınamaz.</p>
            <ul className="mt-4 divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
              {kalemler.map((k) => {
                const yetmez = Number(k.miktar) > Number(k.mevcutStok);
                return (
                  <li key={k.urunNo} className={`flex items-center gap-3 px-3 py-2 ${yetmez ? "bg-red-50" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{k.ad}</p>
                      <p className={`text-xs ${yetmez ? "font-semibold text-red-700" : "text-slate-500"}`}>
                        Stok: {sayiBicimle(k.mevcutStok)} → {sayiBicimle(Number(k.mevcutStok) - Number(k.miktar))} {k.birim}
                        {yetmez && " · yetersiz"}
                      </p>
                    </div>
                    <span className="font-bold text-amber-700 tabular-nums">
                      −{sayiBicimle(k.miktar)} {k.birim}
                    </span>
                  </li>
                );
              })}
            </ul>
            {yetersizler.length > 0 && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
                {yetersizler.length} üründe stok yetersiz. Stok eksiye düşemeyeceği için teslim edildi olarak işaretlenemez; önce stok girişi yapın.
              </p>
            )}
            <form action={teslimEylemi} className="mt-5 flex flex-wrap justify-end gap-2" onSubmit={() => setTimeout(() => setOnayAcik(false), 0)}>
              <input type="hidden" name="id" value={id} />
              <Dugme varyant="hayalet" onClick={() => setOnayAcik(false)}>
                Vazgeç
              </Dugme>
              <GonderDugmesi varyant="basari" disabled={yetersizler.length > 0} bekleme="Kaydediliyor…">
                Evet, stoktan düş ve teslim et
              </GonderDugmesi>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
