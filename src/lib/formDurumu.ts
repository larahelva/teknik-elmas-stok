import { z } from "zod";

export type FormDurumu = {
  basarili?: string;
  hata?: string;
  alanHatalari?: Record<string, string[] | undefined>;
  /** Hata sonrası formu doldurmak için gönderilen değerler (şifreler hariç) */
  degerler?: Record<string, string>;
  /** Her gönderimde değişir; formun sıfırlanması vb. için */
  zaman?: number;
};

export function zodHatasi(err: z.ZodError): FormDurumu {
  return {
    hata: "Lütfen işaretli alanları düzeltin.",
    alanHatalari: z.flattenError(err).fieldErrors as Record<string, string[] | undefined>,
    zaman: Date.now(),
  };
}

export function formVerisi(fd: FormData): Record<string, string> {
  const o: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") o[k] = v;
  return o;
}
