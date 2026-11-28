// İlk kurulum: yönetici hesabı + varsayılan birimler.
// Tekrar çalıştırılabilir; mevcut yöneticinin şifresini DEĞİŞTİRMEZ.
// Çalıştırma: npm run db:seed
import { hash } from "@node-rs/argon2";
import { istemci } from "./lib/istemci";

const db = istemci();

const BIRIMLER = [
  { ad: "Adet", kisaltma: "adet", ondalikIzinli: false },
  { ad: "Kilogram", kisaltma: "kg", ondalikIzinli: true },
  { ad: "Metre", kisaltma: "m", ondalikIzinli: true },
  { ad: "Litre", kisaltma: "lt", ondalikIzinli: true },
  { ad: "Paket", kisaltma: "pk", ondalikIzinli: false },
  { ad: "Takım", kisaltma: "takım", ondalikIzinli: false },
];

async function main() {
  const kullaniciAdi = process.env.SEED_YONETICI_KULLANICI_ADI?.trim().toLocaleLowerCase("tr-TR");
  const adSoyad = process.env.SEED_YONETICI_AD_SOYAD?.trim() || "Sistem Yöneticisi";
  const sifre = process.env.SEED_YONETICI_SIFRE ?? "";

  if (!kullaniciAdi || !/^[a-z0-9._-]{3,32}$/.test(kullaniciAdi)) {
    throw new Error("SEED_YONETICI_KULLANICI_ADI geçersiz (3-32 karakter, a-z 0-9 . _ -).");
  }

  const mevcut = await db.kullanici.findUnique({ where: { kullaniciAdi } });
  if (mevcut) {
    console.log(`✓ Yönetici '${kullaniciAdi}' zaten var (şifresi değiştirilmedi).`);
  } else {
    if (sifre.length < 10) throw new Error("SEED_YONETICI_SIFRE en az 10 karakter olmalı.");
    await db.kullanici.create({
      data: { kullaniciAdi, adSoyad, rol: "YONETICI", sifreHash: await hash(sifre, { memoryCost: 19456, timeCost: 2, parallelism: 1 }) },
    });
    console.log(`✓ Yönetici '${kullaniciAdi}' oluşturuldu.`);
  }

  for (const b of BIRIMLER) {
    await db.birim.upsert({ where: { ad: b.ad }, update: {}, create: b });
  }
  console.log(`✓ ${BIRIMLER.length} birim hazır.`);
}

main()
  .catch((e) => {
    console.error("✗ Seed hatası:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
