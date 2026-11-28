import Link from "next/link";

/** Sorgu parametrelerini koruyarak sayfa bağlantıları üretir. */
export function Sayfalama({ sayfa, sayfaSayisi, yol, parametreler }: { sayfa: number; sayfaSayisi: number; yol: string; parametreler: Record<string, string | undefined> }) {
  if (sayfaSayisi <= 1) return null;
  const href = (s: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(parametreler)) if (v) p.set(k, v);
    if (s > 1) p.set("sayfa", String(s));
    const q = p.toString();
    return q ? `${yol}?${q}` : yol;
  };
  const sinif = "inline-flex h-10 items-center rounded-lg px-4 font-medium ring-1 ring-inset ring-slate-300 bg-white hover:bg-slate-50";
  return (
    <nav className="mt-4 flex items-center justify-between gap-2" aria-label="Sayfalama">
      {sayfa > 1 ? (
        <Link href={href(sayfa - 1)} className={sinif}>
          ← Önceki
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-slate-600">
        Sayfa {sayfa} / {sayfaSayisi}
      </span>
      {sayfa < sayfaSayisi ? (
        <Link href={href(sayfa + 1)} className={sinif}>
          Sonraki →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
