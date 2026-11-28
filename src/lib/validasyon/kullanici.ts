import { z } from "zod";

export const kullaniciAdiSemasi = z
  .string()
  .trim()
  .transform((s) => s.toLocaleLowerCase("tr-TR"))
  .pipe(
    z
      .string()
      .min(3, "Kullanıcı adı en az 3 karakter olmalı.")
      .max(32, "Kullanıcı adı en fazla 32 karakter olabilir.")
      .regex(/^[a-z0-9._-]+$/, "Sadece İngilizce harf, rakam, nokta, tire ve alt çizgi kullanılabilir (ç, ğ, ı, ö, ş, ü olmadan)."),
  );

export const sifreSemasi = z
  .string()
  .min(8, "Şifre en az 8 karakter olmalı.")
  .max(128, "Şifre en fazla 128 karakter olabilir.");

export const rolSemasi = z.enum(["YONETICI", "CALISAN"], { message: "Geçerli bir rol seçin." });

export const girisSemasi = z.object({
  kullaniciAdi: z.string().trim().min(1, "Kullanıcı adı gerekli."),
  sifre: z.string().min(1, "Şifre gerekli."),
});

export const kullaniciEkleSemasi = z.object({
  kullaniciAdi: kullaniciAdiSemasi,
  adSoyad: z.string().trim().min(2, "Ad soyad gerekli.").max(100, "Ad soyad çok uzun."),
  rol: rolSemasi,
  sifre: sifreSemasi,
});

export const kullaniciGuncelleSemasi = z.object({
  id: z.string().min(1),
  adSoyad: z.string().trim().min(2, "Ad soyad gerekli.").max(100, "Ad soyad çok uzun."),
  rol: rolSemasi,
});

export const sifreSifirlaSemasi = z.object({
  id: z.string().min(1),
  sifre: sifreSemasi,
});

export const sifreDegistirSemasi = z
  .object({
    mevcutSifre: z.string().min(1, "Mevcut şifre gerekli."),
    yeniSifre: sifreSemasi,
    yeniSifreTekrar: z.string(),
  })
  .refine((v) => v.yeniSifre === v.yeniSifreTekrar, {
    message: "Yeni şifreler eşleşmiyor.",
    path: ["yeniSifreTekrar"],
  });
