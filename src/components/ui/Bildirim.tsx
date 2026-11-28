import type { FormDurumu } from "@/lib/formDurumu";

export function Bildirim({ durum }: { durum?: FormDurumu }) {
  if (durum?.hata)
    return (
      <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800 ring-1 ring-inset ring-red-200">
        {durum.hata}
      </div>
    );
  if (durum?.basarili)
    return (
      <div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200">
        {durum.basarili}
      </div>
    );
  return null;
}
