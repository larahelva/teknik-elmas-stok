"use client";
import { useActionState, useState } from "react";
import { Alan } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { Dugme, GonderDugmesi } from "@/components/ui/Dugme";
import { anahtarIptal, anahtarOlustur } from "./actions";

export function KopyalanabilirMetin({ metin, etiket }: { metin: string; etiket: string }) {
  const [kopyalandi, setKopyalandi] = useState(false);
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">{etiket}</p>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 rounded-lg bg-slate-100 px-3 py-2.5 font-mono text-sm break-all">{metin}</code>
        <Dugme
          varyant="ikincil"
          onClick={async () => {
            await navigator.clipboard.writeText(metin);
            setKopyalandi(true);
            setTimeout(() => setKopyalandi(false), 2000);
          }}
        >
          {kopyalandi ? "Kopyalandı ✓" : "Kopyala"}
        </Dugme>
      </div>
    </div>
  );
}

export function YeniAnahtarFormu() {
  const [durum, eylem] = useActionState(anahtarOlustur, undefined);
  return (
    <div className="space-y-4">
      <form action={eylem} className="space-y-3">
        {!durum?.yeniAnahtar && <Bildirim durum={durum?.hata ? durum : undefined} />}
        <Alan
          etiket="Anahtar nerede kullanılacak?"
          ad="ad"
          placeholder="örn. Muhasebe bilgisayarı – stok raporu"
          required
          hatalar={durum?.alanHatalari?.ad}
        />
        <GonderDugmesi>Anahtar oluştur</GonderDugmesi>
      </form>
      {durum?.yeniAnahtar && (
        <div className="space-y-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="font-semibold text-amber-900">Bu anahtar yalnızca şimdi gösteriliyor. Kopyalayıp Excel’e girin; sayfa yenilenince bir daha görüntülenemez.</p>
          <KopyalanabilirMetin etiket="Excel parolası (anahtar)" metin={durum.yeniAnahtar} />
        </div>
      )}
    </div>
  );
}

export function IptalDugmesi({ id, ad }: { id: string; ad: string }) {
  const [, eylem] = useActionState(anahtarIptal, undefined);
  return (
    <form
      action={eylem}
      onSubmit={(e) => {
        if (!confirm(`“${ad}” anahtarı iptal edilsin mi? Bu anahtarı kullanan Excel dosyaları artık güncellenemez.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <GonderDugmesi varyant="hayalet" boyut="kucuk" bekleme="…" className="text-red-700 hover:bg-red-50">
        İptal et
      </GonderDugmesi>
    </form>
  );
}
