"use client";
import { useState, type FormEvent } from "react";
import type { z } from "zod";
import { zodHatasi, type FormDurumu } from "./formDurumu";

/**
 * İstemci tarafı doğrulama: sunucuyla aynı Zod şemasını gönderimden önce çalıştırır.
 * Geçersizse gönderimi durdurur; sunucu yine de kendi doğrulamasını yapar.
 */
export function useFormDogrulama(sema: z.ZodType, sunucu: FormDurumu | undefined) {
  const [istemci, setIstemci] = useState<FormDurumu>();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const sonuc = sema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!sonuc.success) {
      e.preventDefault();
      setIstemci(zodHatasi(sonuc.error));
    } else {
      setIstemci(undefined);
    }
  }

  const durum = istemci && (istemci.zaman ?? 0) > (sunucu?.zaman ?? 0) ? istemci : sunucu;
  return { onSubmit, durum, hatalar: durum?.alanHatalari ?? {} };
}
