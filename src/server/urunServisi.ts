import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { tamSayiMi } from "@/lib/miktar";
import { IsKuraliHatasi } from "./hatalar";
import { hareketKaydetTx } from "./stok/hareket";
import { urunIdleriniAra } from "./urunArama";

export const SAYFA_BOYUTU = 50;

export type UrunDurumFiltresi = "aktif" | "kritik" | "pasif" | "tumu";
export type UrunFiltresi = { q?: string; kategoriId?: string; durum: UrunDurumFiltresi; sayfa: number };

export function urunFiltresiCoz(sp: Record<string, string | string[] | undefined>): UrunFiltresi {
  const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  const durum = tek(sp.durum);
  const sayfa = Number(tek(sp.sayfa) ?? 1);
  return {
    q: tek(sp.q)?.slice(0, 100),
    kategoriId: tek(sp.kategori),
    durum: durum === "kritik" || durum === "pasif" || durum === "tumu" ? durum : "aktif",
    sayfa: Number.isInteger(sayfa) && sayfa > 0 ? sayfa : 1,
  };
}

export async function urunWhere(f: Omit<UrunFiltresi, "sayfa">): Promise<Prisma.UrunWhereInput> {
  const where: Prisma.UrunWhereInput = {};
  if (f.durum === "aktif") where.aktif = true;
  if (f.durum === "pasif") where.aktif = false;
  if (f.durum === "kritik") {
    where.aktif = true;
    where.mevcutStok = { lt: db.urun.fields.minStok };
  }
  if (f.kategoriId) where.kategoriId = f.kategoriId === "yok" ? null : f.kategoriId;
  if (f.q) where.id = { in: await urunIdleriniAra(f.q) };
  return where;
}

export async function urunleriListele(f: UrunFiltresi) {
  const where = await urunWhere(f);
  const [urunler, toplam] = await Promise.all([
    db.urun.findMany({
      where,
      include: { birim: true, kategori: true },
      orderBy: [{ ad: "asc" }],
      skip: (f.sayfa - 1) * SAYFA_BOYUTU,
      take: SAYFA_BOYUTU,
    }),
    db.urun.count({ where }),
  ]);
  return { urunler, toplam, sayfaSayisi: Math.max(1, Math.ceil(toplam / SAYFA_BOYUTU)) };
}

/** Excel için stok satırları (sayfalama yok; ürün no sırasıyla) */
export async function stokSatirlari(where: Prisma.UrunWhereInput) {
  const urunler = await db.urun.findMany({
    where,
    orderBy: { urunNo: "asc" },
    select: {
      urunNo: true,
      barkod: true,
      ad: true,
      mevcutStok: true,
      minStok: true,
      guncellenme: true,
      kategori: { select: { ad: true } },
      birim: { select: { kisaltma: true } },
    },
  });
  return urunler.map((u) => ({
    urunNo: u.urunNo,
    barkod: u.barkod,
    ad: u.ad,
    kategori: u.kategori?.ad ?? null,
    birim: u.birim.kisaltma,
    mevcutStok: Number(u.mevcutStok),
    minStok: Number(u.minStok),
    guncellenme: u.guncellenme,
  }));
}

export function kritikUrunSayisi() {
  return db.urun.count({ where: { aktif: true, mevcutStok: { lt: db.urun.fields.minStok } } });
}

type UrunAlanlari = {
  urunNo: string;
  barkod: string | null;
  ad: string;
  aciklama: string | null;
  kategoriId: string | null;
  birimId: string;
  minStok: string;
};

async function urunKontrolleri(v: UrunAlanlari, haricId?: string) {
  const haric = haricId ? { id: { not: haricId } } : {};
  const [noVar, barkodVar, birim, kategori] = await Promise.all([
    db.urun.findFirst({ where: { urunNo: { equals: v.urunNo, mode: "insensitive" }, ...haric }, select: { ad: true } }),
    v.barkod ? db.urun.findFirst({ where: { barkod: v.barkod, ...haric }, select: { ad: true } }) : null,
    db.birim.findUnique({ where: { id: v.birimId } }),
    v.kategoriId ? db.kategori.findUnique({ where: { id: v.kategoriId } }) : null,
  ]);
  if (noVar) throw new IsKuraliHatasi(`Bu ürün no "${noVar.ad}" ürününde kullanılıyor.`, "urunNo");
  if (barkodVar) throw new IsKuraliHatasi(`Bu barkod "${barkodVar.ad}" ürününde kullanılıyor.`, "barkod");
  if (!birim) throw new IsKuraliHatasi("Geçerli bir birim seçin.", "birimId");
  if (v.kategoriId && !kategori) throw new IsKuraliHatasi("Seçilen kategori bulunamadı.", "kategoriId");
  if (!birim.ondalikIzinli && !tamSayiMi(v.minStok)) {
    throw new IsKuraliHatasi(`${birim.ad} biriminde ondalık girilemez.`, "minStok");
  }
  return birim;
}

function benzersizlikHatasi(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    throw new IsKuraliHatasi("Ürün no veya barkod başka bir üründe kullanılıyor.");
  }
  throw e;
}

export async function urunEkle(v: UrunAlanlari & { acilisStogu: string }, kullaniciId: string) {
  const birim = await urunKontrolleri(v);
  if (!birim.ondalikIzinli && !tamSayiMi(v.acilisStogu)) {
    throw new IsKuraliHatasi(`${birim.ad} biriminde ondalık girilemez.`, "acilisStogu");
  }
  try {
    return await db.$transaction(async (tx) => {
      const { acilisStogu, ...alanlar } = v;
      const urun = await tx.urun.create({ data: alanlar });
      // Açılış stoğu da bir hareket olarak kaydedilir; stok yalnızca hareketlerle değişir.
      if (new Prisma.Decimal(acilisStogu).gt(0)) {
        await hareketKaydetTx(tx, { urunId: urun.id, kullaniciId, tur: "GIRIS", miktar: acilisStogu, aciklama: "Açılış stoğu" });
      }
      return urun;
    });
  } catch (e) {
    benzersizlikHatasi(e);
  }
}

export async function urunGuncelle(id: string, v: UrunAlanlari) {
  const mevcut = await db.urun.findUnique({ where: { id } });
  if (!mevcut) throw new IsKuraliHatasi("Ürün bulunamadı.");
  const birim = await urunKontrolleri(v, id);
  if (!birim.ondalikIzinli && !mevcut.mevcutStok.isInteger()) {
    throw new IsKuraliHatasi(`Ürünün stoğu ondalıklı (${mevcut.mevcutStok.toString()}); ondalık kabul etmeyen bir birime geçilemez.`, "birimId");
  }
  try {
    // mevcutStok bilerek güncellenmiyor
    return await db.urun.update({ where: { id }, data: v });
  } catch (e) {
    benzersizlikHatasi(e);
  }
}

export async function urunAktiflikDegistir(id: string, aktif: boolean) {
  await db.urun.update({ where: { id }, data: { aktif } });
}

/** Hiç hareketi veya teslimat kalemi olmayan ürün silinebilir; diğerleri pasife alınır. */
export async function urunSilinebilirMi(id: string) {
  const [hareket, kalem] = await Promise.all([
    db.stokHareketi.count({ where: { urunId: id } }),
    db.teslimatKalemi.count({ where: { urunId: id } }),
  ]);
  return hareket === 0 && kalem === 0;
}

export async function urunSil(id: string) {
  if (!(await urunSilinebilirMi(id))) {
    throw new IsKuraliHatasi("Bu ürünün stok hareketi veya teslimat kaydı var; silinemez. Bunun yerine pasife alabilirsiniz.");
  }
  await db.urun.delete({ where: { id } });
}
