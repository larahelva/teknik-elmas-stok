import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { istanbulGunBaslangici, istanbulGunSonu } from "@/lib/tarihAraligi";
import { urunIdleriniAra } from "./urunArama";

export const HAREKET_SAYFA_BOYUTU = 50;
export const DISA_AKTARMA_SINIRI = 50_000;

export type HareketTuruFiltre = "GIRIS" | "CIKIS" | "SAYIM_DUZELTME";

export type HareketFiltresi = {
  q?: string;
  kullaniciId?: string;
  tur?: HareketTuruFiltre;
  baslangic?: string;
  bitis?: string;
  sayfa: number;
};

export function hareketFiltresiCoz(sp: Record<string, string | string[] | undefined> | URLSearchParams): HareketFiltresi {
  const al = (k: string) => {
    const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const tur = al("tur");
  const sayfa = Number(al("sayfa") ?? 1);
  return {
    q: al("q")?.slice(0, 100),
    kullaniciId: al("kullanici"),
    tur: tur === "GIRIS" || tur === "CIKIS" || tur === "SAYIM_DUZELTME" ? tur : undefined,
    baslangic: istanbulGunBaslangici(al("baslangic")) ? al("baslangic") : undefined,
    bitis: istanbulGunSonu(al("bitis")) ? al("bitis") : undefined,
    sayfa: Number.isInteger(sayfa) && sayfa > 0 ? sayfa : 1,
  };
}

/** Filtreyi URL parametrelerine çevirir (sayfalama ve dışa aktarma bağlantıları için) */
export function hareketFiltresiParametreleri(f: HareketFiltresi): Record<string, string | undefined> {
  return { q: f.q, kullanici: f.kullaniciId, tur: f.tur, baslangic: f.baslangic, bitis: f.bitis };
}

export async function hareketWhere(f: HareketFiltresi): Promise<Prisma.StokHareketiWhereInput> {
  const where: Prisma.StokHareketiWhereInput = {};
  if (f.q) where.urunId = { in: await urunIdleriniAra(f.q) };
  if (f.kullaniciId) where.kullaniciId = f.kullaniciId;
  if (f.tur) where.tur = f.tur;
  const bas = istanbulGunBaslangici(f.baslangic);
  const bit = istanbulGunSonu(f.bitis);
  if (bas || bit) where.tarih = { ...(bas ? { gte: bas } : {}), ...(bit ? { lt: bit } : {}) };
  return where;
}

export const HAREKET_LISTE_SECIMI = {
  id: true,
  tarih: true,
  tur: true,
  miktar: true,
  oncekiStok: true,
  sonrakiStok: true,
  aciklama: true,
  urun: { select: { id: true, urunNo: true, ad: true, birim: { select: { kisaltma: true } } } },
  kullanici: { select: { adSoyad: true, kullaniciAdi: true } },
  teslimat: { select: { id: true, musteriAdi: true } },
} satisfies Prisma.StokHareketiSelect;

export async function hareketleriListele(f: HareketFiltresi) {
  const where = await hareketWhere(f);
  const [hareketler, toplam] = await Promise.all([
    db.stokHareketi.findMany({
      where,
      select: HAREKET_LISTE_SECIMI,
      orderBy: [{ tarih: "desc" }, { id: "desc" }],
      skip: (f.sayfa - 1) * HAREKET_SAYFA_BOYUTU,
      take: HAREKET_SAYFA_BOYUTU,
    }),
    db.stokHareketi.count({ where }),
  ]);
  return { hareketler, toplam, sayfaSayisi: Math.max(1, Math.ceil(toplam / HAREKET_SAYFA_BOYUTU)) };
}

export async function disaAktarmaHareketleri(f: HareketFiltresi) {
  const where = await hareketWhere(f);
  const toplam = await db.stokHareketi.count({ where });
  if (toplam > DISA_AKTARMA_SINIRI) return { asildi: true as const, toplam };
  const hareketler = await db.stokHareketi.findMany({ where, select: HAREKET_LISTE_SECIMI, orderBy: [{ tarih: "desc" }, { id: "desc" }] });
  return { asildi: false as const, toplam, hareketler };
}
