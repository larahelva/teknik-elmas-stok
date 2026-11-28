import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TamLogo } from "@/components/marka/Logo";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { yoneticiIcinZorunlu } from "@/lib/auth/ikiAdim";
import { mevcutKullanici } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { cikisYap } from "../../(app)/actions";
import { IkiAdimKurulum } from "./IkiAdimKurulum";

export const metadata: Metadata = { title: "İki adımlı doğrulama" };

export default async function IkiAdimSayfasi() {
  // oturumGerekli() değil: zorunlu kurulumda yönetici bu sayfaya yönlendirilir (döngü olmasın)
  const k = await mevcutKullanici();
  if (!k) redirect("/giris");
  const { kurtarmaKodlari } = await db.kullanici.findUniqueOrThrow({ where: { id: k.id }, select: { kurtarmaKodlari: true } });
  const zorunlu = k.rol === "YONETICI" && yoneticiIcinZorunlu();

  return (
    <main className="flex min-h-dvh items-start justify-center bg-gradient-to-b from-marka-900 to-marka-700 p-4 sm:items-center">
      <div className="w-full max-w-lg">
        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <TamLogo className="h-12 w-auto" />
            {(k.ikiAdimAktif || !zorunlu) && (
              <Link href="/hesabim" className={dugmeSinifi("hayalet", "kucuk")}>
                ← Uygulamaya dön
              </Link>
            )}
          </div>
          <h1 className="text-xl font-semibold text-slate-900">İki adımlı doğrulama</h1>
          <p className="mt-1 text-sm text-slate-600">
            Girişte şifrenize ek olarak telefonunuzdaki uygulamanın ürettiği 6 haneli kod istenir. Şifreniz başkasının eline geçse
            bile hesabınıza giremez.
          </p>
          {zorunlu && !k.ikiAdimAktif && (
            <p className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 ring-1 ring-inset ring-amber-200">
              Yönetici hesapları için iki adımlı doğrulama zorunludur. Devam etmek için kurulumu tamamlayın.
            </p>
          )}
          <div className="mt-6">
            <IkiAdimKurulum aktif={k.ikiAdimAktif} kapatilabilir={!zorunlu} kalanKurtarma={kurtarmaKodlari.length} />
          </div>
          <form action={cikisYap} className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <p className="text-xs text-slate-500">
              {k.adSoyad} ({k.kullaniciAdi})
            </p>
            <button type="submit" className="text-sm font-medium text-marka-700 hover:underline">
              Çıkış yap
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
