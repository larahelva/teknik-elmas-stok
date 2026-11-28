import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { mevcutKullanici } from "@/lib/auth/oturum";
import { TamLogo } from "@/components/marka/Logo";
import { GirisFormu } from "./GirisFormu";

export const metadata: Metadata = { title: "Giriş" };

export default async function GirisSayfasi({ searchParams }: PageProps<"/giris">) {
  if (await mevcutKullanici()) redirect("/");
  const { donus } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-marka-900 to-marka-700 p-4">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <TamLogo className="h-24 w-auto" />
            <p className="mt-2 text-sm font-medium tracking-wide text-slate-500">STOK TAKİP</p>
          </div>
          <GirisFormu donus={typeof donus === "string" ? donus : undefined} />
        </div>
      </div>
    </main>
  );
}

