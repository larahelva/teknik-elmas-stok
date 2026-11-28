"use client";
import { useActionState } from "react";
import { Alan, girdiSinifi } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { GonderDugmesi } from "@/components/ui/Dugme";
import { useFormDogrulama } from "@/lib/useFormDogrulama";
import { dogrulamaKoduSemasi } from "@/lib/validasyon/ikiAdim";
import { koduDogrula, vazgec } from "./actions";

export function DogrulamaFormu({ donus }: { donus?: string }) {
  const [sunucu, eylem] = useActionState(koduDogrula, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(dogrulamaKoduSemasi, sunucu);

  return (
    <div className="space-y-4">
      <form action={eylem} onSubmit={onSubmit} noValidate className="space-y-5">
        <Bildirim durum={durum} />
        <input type="hidden" name="donus" value={donus ?? ""} />
        <Alan
          key={sunucu?.zaman}
          etiket="Doğrulama kodu"
          ad="kod"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
          required
          placeholder="123456"
          className={`${girdiSinifi} text-center font-mono text-xl tracking-[0.3em]`}
          hatalar={hatalar.kod}
        />
        <GonderDugmesi className="w-full" boyut="buyuk" bekleme="Doğrulanıyor…">
          Doğrula
        </GonderDugmesi>
      </form>
      <p className="text-xs text-slate-500">
        Telefonunuza erişemiyorsanız, kurulumda verilen <strong>kurtarma kodlarından</strong> birini (ör. ABCD-EFGH) aynı kutuya
        yazabilirsiniz. Her kurtarma kodu bir kez kullanılır.
      </p>
      <form action={vazgec}>
        <button type="submit" className="w-full text-center text-sm font-medium text-marka-700 hover:underline">
          Vazgeç, giriş ekranına dön
        </button>
      </form>
    </div>
  );
}
