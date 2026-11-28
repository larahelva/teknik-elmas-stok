import { z } from "zod";
import { miktarCoz } from "@/lib/miktar";

/** Boş bırakılabilen metin → null */
const opsiyonelMetin = (maks: number, mesaj: string) =>
  z
    .string()
    .trim()
    .max(maks, mesaj)
    .transform((s) => (s === "" ? null : s));

/** Miktar metni (Türkçe veya noktalı) → normalize metin; eksi kabul etmez */
export const miktarMetniSemasi = (etiket = "Miktar") =>
  z.string().transform((s, ctx) => {
    const r = miktarCoz(s);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.hata.replace("Miktar", etiket) });
      return z.NEVER;
    }
    if (r.deger.startsWith("-")) {
      ctx.addIssue({ code: "custom", message: `${etiket} eksi olamaz.` });
      return z.NEVER;
    }
    return r.deger;
  });

const urunTemel = {
  urunNo: z.string().trim().min(1, "Ürün no gerekli.").max(50, "Ürün no en fazla 50 karakter.").regex(/^\S+$/, "Ürün no boşluk içeremez."),
  barkod: z
    .string()
    .trim()
    .max(64, "Barkod en fazla 64 karakter.")
    .regex(/^[\x21-\x7E]*$/, "Barkod sadece harf, rakam ve simge içerebilir (boşluk ve Türkçe karakter olmadan).")
    .transform((s) => (s === "" ? null : s)),
  ad: z.string().trim().min(2, "Ürün adı gerekli.").max(150, "Ürün adı en fazla 150 karakter."),
  aciklama: opsiyonelMetin(1000, "Açıklama en fazla 1000 karakter."),
  kategoriId: z
    .string()
    .trim()
    .transform((s) => (s === "" ? null : s)),
  birimId: z.string().trim().min(1, "Birim seçin."),
  minStok: z
    .string()
    .transform((s) => (s.trim() === "" ? "0" : s))
    .pipe(miktarMetniSemasi("Minimum stok")),
};

export const urunEkleSemasi = z.object({
  ...urunTemel,
  acilisStogu: z
    .string()
    .transform((s) => (s.trim() === "" ? "0" : s))
    .pipe(miktarMetniSemasi("Açılış stoğu")),
});

export const urunGuncelleSemasi = z.object({ id: z.string().min(1), ...urunTemel });

export const kategoriSemasi = z.object({
  id: z.string().optional(),
  ad: z.string().trim().min(2, "Kategori adı gerekli.").max(60, "Kategori adı en fazla 60 karakter."),
});

export const birimSemasi = z.object({
  id: z.string().optional(),
  ad: z.string().trim().min(2, "Birim adı gerekli.").max(30, "Birim adı en fazla 30 karakter."),
  kisaltma: z.string().trim().min(1, "Kısaltma gerekli.").max(10, "Kısaltma en fazla 10 karakter."),
  ondalikIzinli: z
    .union([z.literal("on"), z.literal("1"), z.literal("")])
    .optional()
    .transform((v) => v === "on" || v === "1"),
});
