import type { Metadata } from "next";
import Link from "next/link";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { oturumGerekli } from "@/lib/auth/oturum";
import { ROL_ADLARI } from "@/lib/auth/yetkiler";
import { UygulamayiYukle } from "@/components/pwa/UygulamayiYukle";
import { SifreDegistirFormu } from "./SifreDegistirFormu";

export const metadata: Metadata = { title: "Hesabım" };

export default async function HesabimSayfasi() {
  const k = await oturumGerekli();
  return (
    <>
      <SayfaBasligi baslik="Hesabım" />
      <div className="grid max-w-3xl gap-6">
        <Kart baslik="Bilgilerim">
          <dl className="grid gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-slate-500">Ad soyad</dt>
              <dd className="font-medium">{k.adSoyad}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Kullanıcı adı</dt>
              <dd className="font-medium">{k.kullaniciAdi}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Rol</dt>
              <dd className="font-medium">{ROL_ADLARI[k.rol]}</dd>
            </div>
          </dl>
        </Kart>
        <Kart baslik="Telefona uygulama olarak ekle" aciklama="Ana ekranda simgesiyle, tam ekran açılır.">
          <UygulamayiYukle />
        </Kart>
        <Kart
          baslik="İki adımlı doğrulama"
          aciklama="Girişte şifreye ek olarak telefondaki uygulamanın ürettiği kod istenir."
          sag={
            <span className={k.ikiAdimAktif ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-sm font-medium text-emerald-800" : "rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-medium text-slate-700"}>
              {k.ikiAdimAktif ? "Açık" : "Kapalı"}
            </span>
          }
        >
          <Link href="/iki-adim" className={dugmeSinifi(k.ikiAdimAktif ? "ikincil" : "birincil")}>
            {k.ikiAdimAktif ? "Ayarları yönet" : "İki adımlı doğrulamayı aç"}
          </Link>
        </Kart>
        <Kart baslik="Şifre değiştir">
          <SifreDegistirFormu />
        </Kart>
      </div>
    </>
  );
}
