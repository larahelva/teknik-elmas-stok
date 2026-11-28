import type { ReactNode } from "react";

const RENKLER = {
  gri: "bg-slate-100 text-slate-700",
  kirmizi: "bg-red-100 text-red-800",
  yesil: "bg-emerald-100 text-emerald-800",
  sari: "bg-amber-100 text-amber-800",
  marka: "bg-marka-100 text-marka-800",
  mavi: "bg-sky-100 text-sky-800",
} as const;

export function Rozet({ renk = "gri", children }: { renk?: keyof typeof RENKLER; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${RENKLER[renk]}`}>{children}</span>;
}
