import type { ReactNode } from "react";

export function Kart({ baslik, aciklama, children, sag, className = "" }: { baslik?: ReactNode; aciklama?: ReactNode; children: ReactNode; sag?: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 ${className}`}>
      {(baslik || sag) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {baslik && <h2 className="text-lg font-semibold text-slate-900">{baslik}</h2>}
            {aciklama && <p className="mt-0.5 text-sm text-slate-500">{aciklama}</p>}
          </div>
          {sag}
        </div>
      )}
      {children}
    </section>
  );
}

export function SayfaBasligi({ baslik, aciklama, sag }: { baslik: string; aciklama?: ReactNode; sag?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{baslik}</h1>
        {aciklama && <p className="mt-1 text-slate-600">{aciklama}</p>}
      </div>
      {sag}
    </div>
  );
}
