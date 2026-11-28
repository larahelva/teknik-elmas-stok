"use client";
import Link from "next/link";
import { useEffect } from "react";

// Beklenmeyen hatalarda gösterilir. Ayrıntılar sunucu günlüğündedir; kullanıcıya teknik bilgi gösterilmez.
export default function Hata({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const kod = typeof error === "object" && error && "digest" in error ? String((error as { digest?: string }).digest) : null;
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 text-center">
      <p className="text-5xl">⚠️</p>
      <h1 className="text-xl font-semibold">Bir şeyler ters gitti</h1>
      <p className="text-slate-600">İşleminiz tamamlanamadı. Tekrar deneyin; sorun sürerse sistem yöneticisine bildirin.</p>
      {kod && <p className="font-mono text-xs text-slate-400">Hata kodu: {kod}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => retry()} className="rounded-lg bg-marka-700 px-4 py-2.5 font-semibold text-white hover:bg-marka-800">
          Tekrar dene
        </button>
        <Link href="/" className="rounded-lg px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-100">
          Ana sayfa
        </Link>
      </div>
    </div>
  );
}
