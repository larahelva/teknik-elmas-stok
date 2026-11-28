// "Teslim edildi": teslimatın bütün kalemleri için stok çıkışı TEK transaction'da yapılır.
// Bir ürünün stoğu yetmezse hiçbir çıkış yazılmaz ve teslimat durumu değişmez.
// "server-only" içermez; entegrasyon testleri de kullanabilsin diye istemci parametre olarak alınır.
import type { PrismaClient } from "@/generated/prisma/client";
import { sayiBicimle } from "@/lib/format";
import { hareketKaydetTx } from "../stok/hareket";
import { StokHatasi } from "../stok/hesap";

export class TeslimatHatasi extends Error {}

export async function teslimEt(db: PrismaClient, teslimatId: string, kullaniciId: string) {
  return db.$transaction(
    async (tx) => {
      // Teslimat satırını kilitle: aynı teslimat iki kez teslim edilemesin
      const kilit = await tx.$queryRaw<{ durum: string; musteriAdi: string }[]>`
        SELECT durum::text AS durum, "musteriAdi" FROM teslimat WHERE id = ${teslimatId} FOR UPDATE`;
      const t = kilit[0];
      if (!t) throw new TeslimatHatasi("Teslimat bulunamadı.");
      if (t.durum === "TESLIM_EDILDI") throw new TeslimatHatasi("Bu teslimat zaten teslim edildi olarak işaretlenmiş.");
      if (t.durum === "IPTAL") throw new TeslimatHatasi("İptal edilmiş teslimat teslim edilemez. Önce yeniden planlayın.");

      const kalemler = await tx.teslimatKalemi.findMany({
        where: { teslimatId },
        include: { urun: { select: { ad: true, birim: { select: { kisaltma: true } } } } },
        // Ürün satırları hep aynı sırayla kilitlensin (kilitlenme/deadlock önlemi)
        orderBy: { urunId: "asc" },
      });
      if (kalemler.length === 0) throw new TeslimatHatasi("Teslimatta ürün kalemi yok.");

      const hareketler = [];
      for (const k of kalemler) {
        try {
          hareketler.push(
            await hareketKaydetTx(tx, {
              urunId: k.urunId,
              kullaniciId,
              tur: "CIKIS",
              miktar: k.miktar,
              teslimatId,
              aciklama: `Teslimat: ${t.musteriAdi}`,
            }),
          );
        } catch (e) {
          if (e instanceof StokHatasi && e.kod === "YETERSIZ_STOK") {
            throw new TeslimatHatasi(
              `“${k.urun.ad}” için stok yetersiz: ${sayiBicimle(k.miktar)} ${k.urun.birim.kisaltma} gerekiyor. Hiçbir çıkış yapılmadı.`,
            );
          }
          if (e instanceof StokHatasi) throw new TeslimatHatasi(`“${k.urun.ad}”: ${e.message}`);
          throw e;
        }
      }

      await tx.teslimat.update({ where: { id: teslimatId }, data: { durum: "TESLIM_EDILDI", teslimEdilmeTarihi: new Date() } });
      return { hareketSayisi: hareketler.length, musteriAdi: t.musteriAdi };
    },
    { timeout: 20_000 },
  );
}
