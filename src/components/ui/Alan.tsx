import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export const girdiSinifi =
  "block w-full rounded-lg border-0 bg-white px-3 py-2.5 text-base text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-marka-600 aria-[invalid=true]:ring-red-500";

type Ortak = { etiket: string; ad: string; hatalar?: string[]; ipucu?: ReactNode };

export function Alan({ etiket, ad, hatalar, ipucu, id, ...p }: Ortak & Omit<InputHTMLAttributes<HTMLInputElement>, "name">) {
  const alanId = id ?? `alan-${ad}`;
  const hataId = `${alanId}-hata`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={alanId} className="block text-sm font-medium text-slate-700">
        {etiket}
      </label>
      <input
        id={alanId}
        name={ad}
        className={girdiSinifi}
        aria-invalid={hatalar?.length ? true : undefined}
        aria-describedby={hatalar?.length ? hataId : undefined}
        {...p}
      />
      {ipucu && !hatalar?.length && <p className="text-sm text-slate-500">{ipucu}</p>}
      <AlanHatasi id={hataId} hatalar={hatalar} />
    </div>
  );
}

export function SecimAlani({
  etiket,
  ad,
  hatalar,
  id,
  children,
  ...p
}: Ortak & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  const alanId = id ?? `alan-${ad}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={alanId} className="block text-sm font-medium text-slate-700">
        {etiket}
      </label>
      <select id={alanId} name={ad} className={girdiSinifi} aria-invalid={hatalar?.length ? true : undefined} {...p}>
        {children}
      </select>
      <AlanHatasi id={`${alanId}-hata`} hatalar={hatalar} />
    </div>
  );
}

export function AlanHatasi({ id, hatalar }: { id?: string; hatalar?: string[] }) {
  if (!hatalar?.length) return null;
  return (
    <p id={id} className="text-sm text-red-600">
      {hatalar[0]}
    </p>
  );
}
