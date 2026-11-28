"use client";
import { useActionState } from "react";
import { Alan } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { GonderDugmesi } from "@/components/ui/Dugme";
import { useFormDogrulama } from "@/lib/useFormDogrulama";
import { sifreDegistirSemasi } from "@/lib/validasyon/kullanici";
import { sifreDegistir } from "./actions";

export function SifreDegistirFormu() {
  const [sunucu, eylem] = useActionState(sifreDegistir, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(sifreDegistirSemasi, sunucu);
  return (
    <form action={eylem} onSubmit={onSubmit} noValidate className="max-w-sm space-y-4">
      <Bildirim durum={durum} />
      <Alan etiket="Mevcut şifre" ad="mevcutSifre" type="password" autoComplete="current-password" required hatalar={hatalar.mevcutSifre} />
      <Alan etiket="Yeni şifre" ad="yeniSifre" type="password" autoComplete="new-password" required hatalar={hatalar.yeniSifre} ipucu="En az 8 karakter." />
      <Alan etiket="Yeni şifre (tekrar)" ad="yeniSifreTekrar" type="password" autoComplete="new-password" required hatalar={hatalar.yeniSifreTekrar} />
      <GonderDugmesi>Şifreyi değiştir</GonderDugmesi>
    </form>
  );
}
