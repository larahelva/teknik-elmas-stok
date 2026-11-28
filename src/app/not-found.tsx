import Link from "next/link";

export default function Bulunamadi() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-5xl font-bold text-slate-300">404</p>
      <h1 className="text-xl font-semibold">Sayfa bulunamadı</h1>
      <Link href="/" className="font-medium text-marka-700 underline underline-offset-4">
        Ana sayfaya dön
      </Link>
    </main>
  );
}
