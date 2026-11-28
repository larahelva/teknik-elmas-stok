import { z } from "zod";
import { miktarMetniSemasi } from "./urun";

export const stokHareketSemasi = z.object({
  urunId: z.string().min(1, "Önce bir ürün seçin."),
  tur: z.enum(["GIRIS", "CIKIS", "SAYIM_DUZELTME"], { message: "Giriş veya çıkış seçin." }),
  miktar: miktarMetniSemasi("Miktar"),
  aciklama: z
    .string()
    .trim()
    .max(300, "Açıklama en fazla 300 karakter.")
    .optional()
    .transform((s) => s || null),
});

export type StokHareketGirdisi = z.input<typeof stokHareketSemasi>;
