import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { ACIK_TESLIMAT_DURUMLARI, type TeslimatDurumuAdi } from "@/lib/etiketler";
import { tamSayiMi } from "@/lib/miktar";
import { IsKuraliHatasi } from "./hatalar";
import { eksikHesapla, type EksikHesabiSonucu } from "./uretim/eksikHesabi";

export const gunMetni = (d: Date) => d.toISOString().slice(0, 10);
export const gundenTarih = (g: string) => new Date(`${g}T00:00:00Z`);

type KaydetGirdisi = {
  id?: string;
  musteriAdi: string;
  teslimTarihi: string;
  durum: "PLANLANDI" | "HAZIRLANIYOR";
  not: string | null;
  kalemler: { urunId: string; miktar: string }[];
};

async function kalemKontrolu(kalemler: KaydetGirdisi["kalemler"]) {
  const urunler = await db.urun.findMany({
    where: { id: { in: kalemler.map((k) => k.urunId) } },
    select: { id: true, ad: true, aktif: true, birim: { select: { ad: true, ondalikIzinli: true } } },
  });
  const harita = new Map(urunler.map((u) => [u.id, u]));
  kalemler.forEach((k, i) => {
    const u = harita.get(k.urunId);
    if (!u) throw new IsKuraliHatasi("Ürün bulunamadı.", `kalemler.${i}.urunId`);
    if (!u.aktif) throw new IsKuraliHatasi(`“${u.ad}” pasif durumda.`, `kalemler.${i}.urunId`);
    if (!u.birim.ondalikIzinli && !tamSayiMi(k.miktar)) {
      throw new IsKuraliHatasi(`${u.birim.ad} biriminde ondalık girilemez.`, `kalemler.${i}.miktar`);
    }
  });
}

export async function teslimatKaydet(v: KaydetGirdisi, kullaniciId: string) {
  await kalemKontrolu(v.kalemler);
  const veri = { musteriAdi: v.musteriAdi, teslimTarihi: gundenTarih(v.teslimTarihi), durum: v.durum, not: v.not };
  return db.$transaction(async (tx) => {
    if (v.id) {
      const mevcut = await tx.teslimat.findUnique({ where: { id: v.id }, select: { durum: true } });
      if (!mevcut) throw new IsKuraliHatasi("Teslimat bulunamadı.");
      if (mevcut.durum === "TESLIM_EDILDI") throw new IsKuraliHatasi("Teslim edilmiş teslimat değiştirilemez.");
      await tx.teslimatKalemi.deleteMany({ where: { teslimatId: v.id } });
      return tx.teslimat.update({
        where: { id: v.id },
        // İptal edilmiş teslimat düzenlenirse iptal durumu korunur
        data: { ...veri, durum: mevcut.durum === "IPTAL" ? "IPTAL" : v.durum, kalemler: { create: v.kalemler } },
      });
    }
    return tx.teslimat.create({ data: { ...veri, olusturanId: kullaniciId, kalemler: { create: v.kalemler } } });
  });
}

const IZINLI_GECISLER: Record<TeslimatDurumuAdi, TeslimatDurumuAdi[]> = {
  PLANLANDI: ["HAZIRLANIYOR", "IPTAL"],
  HAZIRLANIYOR: ["PLANLANDI", "IPTAL"],
  IPTAL: ["PLANLANDI"],
  TESLIM_EDILDI: [],
};

/** "Teslim edildi" dışındaki durum değişiklikleri (o işlem stok çıkışı yapar: teslimEt) */
export async function durumDegistir(id: string, yeni: TeslimatDurumuAdi) {
  const t = await db.teslimat.findUnique({ where: { id }, select: { durum: true, musteriAdi: true } });
  if (!t) throw new IsKuraliHatasi("Teslimat bulunamadı.");
  if (!IZINLI_GECISLER[t.durum].includes(yeni)) throw new IsKuraliHatasi("Bu durum değişikliği yapılamaz.");
  await db.teslimat.update({ where: { id }, data: { durum: yeni } });
  return t;
}

export async function teslimatSil(id: string) {
  const t = await db.teslimat.findUnique({ where: { id }, select: { durum: true, musteriAdi: true } });
  if (!t) throw new IsKuraliHatasi("Teslimat bulunamadı.");
  if (t.durum === "TESLIM_EDILDI") throw new IsKuraliHatasi("Teslim edilmiş teslimat silinemez (stok hareketleri bağlı).");
  await db.teslimat.delete({ where: { id } });
  return t;
}

/** Açık teslimatların tamamı için güncel stokla eksik hesabı (takvim, detay, üretim ihtiyacı) */
export async function acikTeslimatEksikHesabi(sonTarih?: string): Promise<EksikHesabiSonucu> {
  const teslimatlar = await db.teslimat.findMany({
    where: {
      durum: { in: ACIK_TESLIMAT_DURUMLARI },
      ...(sonTarih ? { teslimTarihi: { lte: gundenTarih(sonTarih) } } : {}),
    },
    select: { id: true, teslimTarihi: true, olusturulma: true, kalemler: { select: { urunId: true, miktar: true } } },
  });
  const urunIdleri = [...new Set(teslimatlar.flatMap((t) => t.kalemler.map((k) => k.urunId)))];
  const urunler = await db.urun.findMany({ where: { id: { in: urunIdleri } }, select: { id: true, mevcutStok: true } });
  return eksikHesapla(
    new Map(urunler.map((u) => [u.id, u.mevcutStok.toString()])),
    teslimatlar.map((t) => ({
      id: t.id,
      teslimTarihi: gunMetni(t.teslimTarihi),
      olusturulma: t.olusturulma,
      kalemler: t.kalemler.map((k) => ({ urunId: k.urunId, miktar: k.miktar.toString() })),
    })),
  );
}

export type TakvimOlayi = {
  id: string;
  musteriAdi: string;
  tarih: string;
  durum: TeslimatDurumuAdi;
  kalemSayisi: number;
  eksikVar: boolean;
};

export async function takvimOlaylari(baslangic: string, bitis: string): Promise<TakvimOlayi[]> {
  const [teslimatlar, hesap] = await Promise.all([
    db.teslimat.findMany({
      where: { teslimTarihi: { gte: gundenTarih(baslangic), lt: gundenTarih(bitis) } },
      select: { id: true, musteriAdi: true, teslimTarihi: true, durum: true, _count: { select: { kalemler: true } } },
      orderBy: [{ teslimTarihi: "asc" }, { olusturulma: "asc" }],
    }),
    acikTeslimatEksikHesabi(),
  ]);
  return teslimatlar.map((t) => ({
    id: t.id,
    musteriAdi: t.musteriAdi,
    tarih: gunMetni(t.teslimTarihi),
    durum: t.durum,
    kalemSayisi: t._count.kalemler,
    eksikVar: hesap.teslimatlar.get(t.id)?.eksikVar ?? false,
  }));
}

export function benzersizlikHatasi(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    throw new IsKuraliHatasi("Aynı ürün bir teslimatta iki kez yer alamaz.");
  }
  throw e;
}
