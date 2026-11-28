import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TamLogo } from "@/components/marka/Logo";
import { bekleyenOturum } from "@/lib/auth/oturum";
import { DogrulamaFormu } from "./DogrulamaFormu";

export const metadata: Metadata = { title: "Doğrulama kodu" };

export default async function DogrulamaSayfasi({ searchParams }: PageProps<"/giris/dogrulama">) {
  if (!(await bekleyenOturum())) redirect("/giris");
  const { donus } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-marka-900 to-marka-700 p-4">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
          <div className="mb-5 flex flex-col items-center text-center">
            <TamLogo className="h-16 w-auto" />
            <h1 className="mt-4 text-lg font-semibold text-slate-900">İki adımlı doğrulama</h1>
            <p className="mt-1 text-sm text-slate-600">Telefonunuzdaki doğrulama uygulamasında görünen 6 haneli kodu girin.</p>
          </div>
          <DogrulamaFormu donus={typeof donus === "string" ? donus : undefined} />
        </div>
      </div>
    </main>
  );
}
