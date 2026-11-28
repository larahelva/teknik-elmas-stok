// Geliştirme/test için örnek veri. CANLI ortamda çalıştırmayın.
// Çalıştırma: npm run db:ornek   (önce npm run db:seed)
// Tekrar çalıştırılabilir: var olan kayıtlar değiştirilmez.
import { hash } from "@node-rs/argon2";
import { hareketKaydet } from "../src/server/stok/hareket";
import { istemci } from "./lib/istemci";

const db = istemci();

const KULLANICILAR = [
  { kullaniciAdi: "ayse.kaya", adSoyad: "Ayşe Kaya", rol: "CALISAN" as const },
  { kullaniciAdi: "mehmet.demir", adSoyad: "Mehmet Demir", rol: "CALISAN" as const },
  { kullaniciAdi: "fatma.sahin", adSoyad: "Fatma Şahin", rol: "CALISAN" as const },
  { kullaniciAdi: "ali.yildiz", adSoyad: "Ali Yıldız", rol: "YONETICI" as const },
];

// Teknik Elmas cam işleme takımları üretir (teknikelmas.com); örnekler bu alandan seçildi.
const KATEGORILER = ["Kenar Taşlama Çarkları", "Cam Delme Matkapları", "Freze ve Gravür", "Polisaj Çarkları", "Hammadde", "Ambalaj"];

// [ürün no, barkod, ad, kategori, birim adı, min stok, açılış stoğu]
const URUNLER: [string, string | null, string, string, string, number, number][] = [
  ["TE-KT-150P", "8691234500011", "Elmas Kenar Taşlama Çarkı Ø150 Premium", "Kenar Taşlama Çarkları", "Adet", 20, 46],
  ["TE-KT-150S", "8691234500028", "Elmas Kenar Taşlama Çarkı Ø150 Standart", "Kenar Taşlama Çarkları", "Adet", 15, 9],
  ["TE-KT-175", "8691234500035", "Elmas Kenar Taşlama Çarkı Ø175", "Kenar Taşlama Çarkları", "Adet", 10, 12],
  ["TE-KT-200", "8691234500042", "Elmas Kenar Taşlama Çarkı Ø200", "Kenar Taşlama Çarkları", "Adet", 5, 3],
  ["TE-CM-06", "8691234500059", "Cam Delme Matkabı Ø6 mm", "Cam Delme Matkapları", "Adet", 100, 340],
  ["TE-CM-12", "8691234500066", "Cam Delme Matkabı Ø12 mm", "Cam Delme Matkapları", "Adet", 100, 85],
  ["TE-CM-35", "8691234500073", "Cam Delme Matkabı Ø35 mm", "Cam Delme Matkapları", "Adet", 50, 120],
  ["TE-FR-20", "8691234500080", "Elmas Freze Ucu Ø20 mm (CNC)", "Freze ve Gravür", "Adet", 10, 24],
  ["TE-GR-100", "8691234500097", "Gravür Çarkı Ø100 mm", "Freze ve Gravür", "Adet", 10, 18],
  ["TE-PL-R150", "8691234500103", "Reçine Polisaj Çarkı Ø150", "Polisaj Çarkları", "Adet", 8, 0],
  ["TE-PL-K150", "8691234500110", "Keçe Polisaj Çarkı Ø150", "Polisaj Çarkları", "Adet", 40, 56],
  ["TE-PL-10S", "8691234500127", "10S Cila Çarkı Ø150", "Polisaj Çarkları", "Adet", 30, 24],
  ["HM-ELM-T", null, "Sentetik Elmas Tozu", "Hammadde", "Kilogram", 2, 5.75],
  ["HM-SRY-O", null, "Seryum Oksit", "Hammadde", "Kilogram", 25, 61.5],
  ["HM-BRZ-T", null, "Bronz Bağlayıcı Toz", "Hammadde", "Kilogram", 50, 32.4],
  ["HM-CLK-G", null, "Çelik Gövde Ø150 mm", "Hammadde", "Adet", 30, 75],
  ["AM-KUT-K", "8691234500134", "Karton Kutu (Küçük)", "Ambalaj", "Adet", 200, 650],
  ["AM-KUT-B", "8691234500141", "Karton Kutu (Büyük)", "Ambalaj", "Adet", 100, 140],
];

// Örnek teslimatlar: [müşteri, bugünden kaç gün sonra, durum, kalemler [ürün no, miktar]]
const TESLIMATLAR: [string, number, "PLANLANDI" | "HAZIRLANIYOR" | "IPTAL", [string, number][]][] = [
  ["Trakya Cam – Lüleburgaz", 1, "HAZIRLANIYOR", [["TE-KT-150P", 20], ["TE-PL-K150", 30]]],
  ["Yorglass", 3, "PLANLANDI", [["TE-CM-06", 150], ["TE-CM-12", 60]]],
  ["Özvardar Cam", 5, "PLANLANDI", [["TE-KT-150S", 12], ["TE-KT-200", 2]]],
  ["Hatipoğlu Cam", 8, "PLANLANDI", [["TE-CM-12", 40], ["TE-FR-20", 10]]],
  ["Merva Cam", 12, "PLANLANDI", [["TE-KT-150P", 30], ["TE-PL-R150", 6]]],
  ["Çıraylar Cam", 15, "PLANLANDI", [["TE-GR-100", 8], ["TE-PL-10S", 20]]],
  ["GM Teknik", 21, "PLANLANDI", [["TE-CM-35", 50], ["TE-KT-175", 6]]],
  ["Star Grup Cam", 9, "IPTAL", [["TE-KT-150P", 10]]],
  ["KCS Cam", 27, "PLANLANDI", [["TE-CM-06", 200], ["TE-KT-175", 8]]],
];

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Örnek veri canlı ortamda yüklenemez.");
  const sifre = process.env.SEED_ORNEK_SIFRE ?? "";
  if (sifre.length < 8) throw new Error("SEED_ORNEK_SIFRE en az 8 karakter olmalı (.env).");
  const sifreHash = await hash(sifre, { memoryCost: 19456, timeCost: 2, parallelism: 1 });

  for (const k of KULLANICILAR) {
    await db.kullanici.upsert({ where: { kullaniciAdi: k.kullaniciAdi }, update: {}, create: { ...k, sifreHash } });
  }
  console.log(`✓ ${KULLANICILAR.length} örnek kullanıcı hazır (şifre: .env → SEED_ORNEK_SIFRE).`);

  for (const ad of KATEGORILER) await db.kategori.upsert({ where: { ad }, update: {}, create: { ad } });
  const kategoriler = new Map((await db.kategori.findMany()).map((k) => [k.ad, k.id]));
  const birimler = new Map((await db.birim.findMany()).map((b) => [b.ad, b.id]));
  if (birimler.size === 0) throw new Error("Önce npm run db:seed çalıştırın (birimler yok).");

  const yonetici = await db.kullanici.findFirst({ where: { rol: "YONETICI", aktif: true }, orderBy: { olusturulma: "asc" } });
  if (!yonetici) throw new Error("Aktif yönetici yok; önce npm run db:seed çalıştırın.");

  let yeni = 0;
  for (const [urunNo, barkod, ad, kategori, birim, minStok, acilis] of URUNLER) {
    if (await db.urun.findUnique({ where: { urunNo } })) continue;
    const u = await db.urun.create({
      data: { urunNo, barkod, ad, kategoriId: kategoriler.get(kategori)!, birimId: birimler.get(birim)!, minStok },
    });
    if (acilis > 0) {
      await hareketKaydet(db, { urunId: u.id, kullaniciId: yonetici.id, tur: "GIRIS", miktar: acilis, aciklama: "Açılış stoğu" });
    }
    yeni++;
  }
  console.log(`✓ ${yeni} yeni örnek ürün eklendi (toplam ${URUNLER.length}).`);

  // Teslimatlar (yalnızca hiç teslimat yoksa; tekrar çalıştırınca çoğalmasın)
  if ((await db.teslimat.count()) === 0) {
    const urunIdleri = new Map((await db.urun.findMany({ select: { id: true, urunNo: true } })).map((u) => [u.urunNo, u.id]));
    const bugun = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }) + "T00:00:00Z");
    for (const [musteriAdi, gun, durum, kalemler] of TESLIMATLAR) {
      await db.teslimat.create({
        data: {
          musteriAdi,
          teslimTarihi: new Date(bugun.getTime() + gun * 86_400_000),
          durum,
          olusturanId: yonetici.id,
          kalemler: { create: kalemler.map(([no, miktar]) => ({ urunId: urunIdleri.get(no)!, miktar })) },
        },
      });
    }
    console.log(`✓ ${TESLIMATLAR.length} örnek teslimat eklendi.`);
  } else {
    console.log("✓ Teslimatlar zaten var; örnek teslimat eklenmedi.");
  }
}

main()
  .catch((e) => {
    console.error("✗ Örnek veri hatası:", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
