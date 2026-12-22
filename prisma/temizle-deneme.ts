// Deneme verilerini temizler: teslimatlar ve stok hareketleri silinir, stoklar sıfırlanır,
// isteğe bağlı olarak listede olmayan kullanıcılar, ürünler ve denetim kaydı da silinir.
//
// Varsayılan olarak HİÇBİR ŞEY SİLMEZ, yalnızca ne silineceğini gösterir.
// Gerçekten silmek için sonuna --uygula ekleyin.
//
//   npx tsx prisma/temizle-deneme.ts                         # durum: kullanıcılar ve kayıt sayıları
//   npx tsx prisma/temizle-deneme.ts --kalsin=basakyrl,ahmet  # silinecekleri göster
//   npx tsx prisma/temizle-deneme.ts --kalsin=basakyrl,ahmet --uygula
//
// Seçenekler:
//   --kalsin=a,b,c  Kalacak kullanıcı adları; diğer bütün kullanıcılar silinir (verilmezse kullanıcılara dokunulmaz)
//   --urunler       Ürünleri ve kategorileri de sil (verilmezse ürünler kalır, stokları 0 olur)
//   --denetim       Denetim kaydını (kim ne yaptı geçmişi) da sil
//   --uygula        Gerçekten sil (yoksa yalnızca önizleme)
import { istemci } from "./lib/istemci";

const argumanlar = process.argv.slice(2);
const bayrak = (ad: string) => argumanlar.includes(`--${ad}`);
const kalsinArg = argumanlar.find((a) => a.startsWith("--kalsin="));
const kalsin = kalsinArg
  ? kalsinArg.slice("--kalsin=".length).split(",").map((s) => s.trim().toLocaleLowerCase("tr-TR")).filter(Boolean)
  : null;
const urunlerDe = bayrak("urunler");
const denetimDe = bayrak("denetim");
const uygula = bayrak("uygula");

const db = istemci();

async function main() {
  const adres = new URL(process.env.DATABASE_URL!);
  console.log(`Veritabanı: ${adres.hostname}${adres.pathname}\n`);

  const kullanicilar = await db.kullanici.findMany({ orderBy: [{ rol: "asc" }, { kullaniciAdi: "asc" }] });
  console.log("Kullanıcılar:");
  for (const k of kullanicilar) {
    const isaret = kalsin ? (kalsin.includes(k.kullaniciAdi) ? "KALIR  " : "SİLİNİR") : "       ";
    console.log(`  ${isaret}  ${k.kullaniciAdi.padEnd(20)} ${k.adSoyad.padEnd(24)} ${k.rol === "YONETICI" ? "Yönetici" : "Çalışan"}${k.aktif ? "" : " (pasif)"}`);
  }

  if (kalsin) {
    const bilinmeyen = kalsin.filter((ad) => !kullanicilar.some((k) => k.kullaniciAdi === ad));
    if (bilinmeyen.length) throw new Error(`Bu kullanıcı adları bulunamadı: ${bilinmeyen.join(", ")}. Yazımı kontrol edin.`);
    const yoneticiKalir = kullanicilar.some((k) => kalsin.includes(k.kullaniciAdi) && k.rol === "YONETICI" && k.aktif);
    if (!yoneticiKalir) throw new Error("Kalacaklar arasında en az bir aktif yönetici olmalı (yoksa kimse yönetim yapamaz).");
  }
  const silinecekIdler = kalsin ? kullanicilar.filter((k) => !kalsin.includes(k.kullaniciAdi)).map((k) => k.id) : [];

  const [teslimat, hareket, urun, kategori, denetim, excel] = await Promise.all([
    db.teslimat.count(),
    db.stokHareketi.count(),
    db.urun.count(),
    db.kategori.count(),
    db.denetimKaydi.count(),
    db.excelAnahtari.count({ where: { olusturanId: { in: silinecekIdler } } }),
  ]);

  console.log("\nYapılacaklar:");
  console.log(`  - ${teslimat} teslimat (kalemleriyle) silinir`);
  console.log(`  - ${hareket} stok hareketi silinir`);
  console.log(urunlerDe ? `  - ${urun} ürün ve ${kategori} kategori silinir` : `  - ${urun} ürün kalır, stokları 0 yapılır`);
  if (kalsin) console.log(`  - ${silinecekIdler.length} kullanıcı silinir${excel ? ` (oluşturdukları ${excel} Excel anahtarıyla)` : ""}`);
  console.log(denetimDe ? `  - ${denetim} denetim kaydı silinir` : `  - Denetim kaydı (${denetim}) kalır`);

  if (!uygula) {
    console.log("\nBu yalnızca önizleme; hiçbir şey silinmedi. Silmek için komutun sonuna --uygula ekleyin.");
    return;
  }

  await db.$transaction(async (tx) => {
    await tx.teslimatKalemi.deleteMany();
    await tx.stokHareketi.deleteMany();
    await tx.teslimat.deleteMany();
    if (urunlerDe) {
      await tx.urun.deleteMany();
      await tx.kategori.deleteMany();
    } else {
      await tx.urun.updateMany({ data: { mevcutStok: 0 } });
    }
    if (silinecekIdler.length) {
      await tx.excelAnahtari.deleteMany({ where: { olusturanId: { in: silinecekIdler } } });
      await tx.kullanici.deleteMany({ where: { id: { in: silinecekIdler } } }); // oturumları da silinir
    }
    if (denetimDe) await tx.denetimKaydi.deleteMany();
    await tx.girisDenemesi.deleteMany();
  });
  console.log("\nTamamlandı.");
}

main()
  .catch((e) => {
    console.error(`\nHata: ${e instanceof Error ? e.message : e}\nHiçbir şey silinmedi.`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
