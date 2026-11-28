// Stok hareketini kaydeden TEK yer. Ürünün mevcut stoğu yalnızca buradan değişir.
// "server-only" içermez; seed script'i ve testler de kullanabilsin diye istemci parametre olarak alınır.
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { hareketHesapla, StokHatasi, type HareketIstegi } from "./hesap";

export type HareketGirdisi = HareketIstegi & {
  urunId: string;
  kullaniciId: string;
  aciklama?: string | null;
  teslimatId?: string | null;
};

type KilitliUrun = { id: string; mevcutStok: string; aktif: boolean; ondalikIzinli: boolean };

/**
 * Mevcut bir transaction içinde hareket kaydeder.
 * Ürün satırı `SELECT … FOR UPDATE` ile kilitlenir: aynı ürüne eşzamanlı gelen
 * ikinci işlem, birincinin transaction'ı bitene kadar bekler ve güncel stoğu görür.
 * Birden fazla ürün için çağıranlar, kilitlenmeyi (deadlock) önlemek için ürünleri urunId sırasıyla işlemelidir.
 */
export async function hareketKaydetTx(tx: Prisma.TransactionClient, g: HareketGirdisi) {
  const satirlar = await tx.$queryRaw<KilitliUrun[]>`
    SELECT u.id, u."mevcutStok"::text AS "mevcutStok", u.aktif, b."ondalikIzinli"
    FROM urun u JOIN birim b ON b.id = u."birimId"
    WHERE u.id = ${g.urunId}
    FOR UPDATE OF u`;
  const urun = satirlar[0];
  if (!urun) throw new StokHatasi("Ürün bulunamadı.", "URUN_YOK");
  if (!urun.aktif) throw new StokHatasi("Bu ürün pasif durumda; stok hareketi yapılamaz.", "URUN_PASIF");

  const h = hareketHesapla(urun.mevcutStok, g, urun.ondalikIzinli);

  await tx.urun.update({ where: { id: urun.id }, data: { mevcutStok: h.sonrakiStok } });
  return tx.stokHareketi.create({
    data: {
      urunId: urun.id,
      tur: g.tur,
      miktar: h.miktar,
      oncekiStok: h.oncekiStok,
      sonrakiStok: h.sonrakiStok,
      aciklama: g.aciklama?.trim() || null,
      kullaniciId: g.kullaniciId,
      teslimatId: g.teslimatId ?? null,
    },
  });
}

/** Tek bir hareketi kendi transaction'ında kaydeder. */
export function hareketKaydet(db: PrismaClient, g: HareketGirdisi) {
  return db.$transaction((tx) => hareketKaydetTx(tx, g));
}
