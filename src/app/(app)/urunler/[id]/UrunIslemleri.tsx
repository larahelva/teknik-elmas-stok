"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Bildirim } from "@/components/ui/Bildirim";
import { dugmeSinifi, GonderDugmesi } from "@/components/ui/Dugme";
import { urunAktiflik, urunSil } from "../actions";

export function UrunIslemleri({ id, ad, aktif, silinebilir, yonetebilir }: { id: string; ad: string; aktif: boolean; silinebilir: boolean; yonetebilir: boolean }) {
  const [aktiflikDurumu, aktiflikEylemi] = useActionState(urunAktiflik, undefined);
  const [silDurumu, silEylemi] = useActionState(urunSil, undefined);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Link href={`/urunler/${id}/duzenle`} className={dugmeSinifi("ikincil")}>
          Düzenle
        </Link>
        {yonetebilir && (
          <form
            action={aktiflikEylemi}
            onSubmit={(e) => {
              if (aktif && !confirm(`"${ad}" pasife alınsın mı? Pasif ürünlere stok hareketi yapılamaz.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="aktif" value={aktif ? "0" : "1"} />
            <GonderDugmesi varyant="ikincil" bekleme="…">
              {aktif ? "Pasife al" : "Aktif et"}
            </GonderDugmesi>
          </form>
        )}
        {silinebilir && (
          <form
            action={silEylemi}
            onSubmit={(e) => {
              if (!confirm(`"${ad}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={id} />
            <GonderDugmesi varyant="tehlike" bekleme="Siliniyor…">
              Sil
            </GonderDugmesi>
          </form>
        )}
      </div>
      <Bildirim durum={silDurumu ?? aktiflikDurumu} />
    </div>
  );
}
