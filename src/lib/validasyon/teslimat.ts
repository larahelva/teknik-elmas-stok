import { z } from "zod";
import { miktarMetniSemasi } from "./urun";

const gunSemasi = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli bir teslim tarihi seçin.")
  .refine((g) => {
    const d = new Date(`${g}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === g;
  }, "Geçerli bir teslim tarihi seçin.");

export const teslimatKalemSemasi = z.object({
  urunId: z.string().min(1, "Ürün seçin."),
  miktar: miktarMetniSemasi("Miktar").refine((m) => Number(m) > 0, "Miktar sıfırdan büyük olmalı."),
});

export const teslimatSemasi = z
  .object({
    id: z.string().optional(),
    musteriAdi: z.string().trim().min(2, "Müşteri / firma adı gerekli.").max(150, "En fazla 150 karakter."),
    teslimTarihi: gunSemasi,
    durum: z.enum(["PLANLANDI", "HAZIRLANIYOR"]).default("PLANLANDI"),
    not: z
      .string()
      .trim()
      .max(1000, "Not en fazla 1000 karakter.")
      .optional()
      .transform((s) => s || null),
    kalemler: z.array(teslimatKalemSemasi).min(1, "En az bir ürün kalemi ekleyin.").max(100, "En fazla 100 kalem eklenebilir."),
  })
  .superRefine((v, ctx) => {
    const gorulen = new Set<string>();
    v.kalemler.forEach((k, i) => {
      if (gorulen.has(k.urunId)) ctx.addIssue({ code: "custom", path: ["kalemler", i, "urunId"], message: "Bu ürün listede zaten var; miktarı birleştirin." });
      gorulen.add(k.urunId);
    });
  });

export type TeslimatGirdisi = z.input<typeof teslimatSemasi>;
