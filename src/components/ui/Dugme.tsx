"use client";
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes } from "react";
import { dugmeSinifi, type Boyut, type Varyant } from "./dugmeSinifi";

export { dugmeSinifi };

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { varyant?: Varyant; boyut?: Boyut };

export function Dugme({ varyant, boyut, className = "", type = "button", ...p }: Props) {
  return <button type={type} className={dugmeSinifi(varyant, boyut, className)} {...p} />;
}

/** Form içinde: gönderim sürerken devre dışı kalır. */
export function GonderDugmesi({ children, bekleme = "Kaydediliyor…", disabled, ...p }: Props & { bekleme?: string }) {
  const { pending } = useFormStatus();
  return (
    <Dugme type="submit" disabled={pending || disabled} aria-busy={pending} {...p}>
      {pending ? bekleme : children}
    </Dugme>
  );
}
