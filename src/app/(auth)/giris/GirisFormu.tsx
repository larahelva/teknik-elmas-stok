"use client";
import { useActionState } from "react";
import { Alan } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { GonderDugmesi } from "@/components/ui/Dugme";
import { useFormDogrulama } from "@/lib/useFormDogrulama";
import { girisSemasi } from "@/lib/validasyon/kullanici";
import { girisYap } from "./actions";

export function GirisFormu({ donus }: { donus?: string }) {
  const [sunucu, eylem] = useActionState(girisYap, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(girisSemasi, sunucu);

  return (
    <form action={eylem} onSubmit={onSubmit} noValidate className="space-y-5">
      <Bildirim durum={durum} />
      <input type="hidden" name="donus" value={donus ?? ""} />
      <Alan
        etiket="Kullanıcı adı"
        ad="kullaniciAdi"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoFocus
        required
        defaultValue={sunucu?.degerler?.kullaniciAdi}
        hatalar={hatalar.kullaniciAdi}
      />
      <Alan etiket="Şifre" ad="sifre" type="password" autoComplete="current-password" required hatalar={hatalar.sifre} />
      <GonderDugmesi className="w-full" boyut="buyuk" bekleme="Giriş yapılıyor…">
        Giriş yap
      </GonderDugmesi>
    </form>
  );
}
