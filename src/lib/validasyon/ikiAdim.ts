import { z } from "zod";

/** 6 haneli kod ya da kurtarma kodu (XXXX-XXXX) */
export const dogrulamaKoduSemasi = z.object({
  kod: z
    .string()
    .trim()
    .min(6, "Kodu girin.")
    .max(20, "Kod çok uzun.")
    .regex(/^[0-9A-Za-z\s-]+$/, "Geçersiz karakter."),
});
