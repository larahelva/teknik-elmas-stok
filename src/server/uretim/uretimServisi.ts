import "server-only";
import { db } from "@/lib/db";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { acikTeslimatEksikHesabi, gundenTarih, gunMetni } from "../teslimatServisi";
import { araliktakiIhtiyac } from "./eksikHesabi";

export type UretimFiltresi = { baslangic?: string; bitis: string; minStokDahil: boolean };

const GUN = /^\d{4}-\d{2}-\d{2}$/;
const gecerliGun = (g?: string | null) => !!g && GUN.test(g) && gunMetni(gundenTarih(g)) === g;

export function uretimFiltresiCoz(sp: Record<string, string | string[] | undefined> | URLSearchParams): UretimFiltresi {
  const al = (k: string) => {
    const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const bugun = istanbulBugun();
  const varsayilanBitis = gunMetni(new Date(gundenTarih(bugun).getTime() + 30 * 86_400_000));
  const bitis = gecerliGun(al("bitis")) ? al("bitis")! : varsayilanBitis;
  const baslangic = gecerliGun(al("baslangic")) && al("baslangic")! <= bitis ? al("baslangic") : undefined;
  return { baslangic, bitis, minStokDahil: al("min") === "1" };
}

export function uretimParametreleri(f: UretimFiltresi): Record<string, string | undefined> {
  return { baslangic: f.baslangic, bitis: f.bitis, min: f.minStokDahil ? "1" : undefined };
}

export async function uretimIhtiyaci(f: UretimFiltresi) {
  const hesap = await acikTeslimatEksikHesabi(f.bitis);
  const urunIdleri = new Set<string>();
  for (const t of hesap.teslimatlar.values()) for (const k of t.kalemler) urunIdleri.add(k.urunId);

  const urunler = await db.urun.findMany({
    where: f.minStokDahil ? { OR: [{ id: { in: [...urunIdleri] } }, { aktif: true }] } : { id: { in: [...urunIdleri] } },
    select: { id: true, urunNo: true, ad: true, aktif: true, mevcutStok: true, minStok: true, birim: { select: { kisaltma: true } }, kategori: { select: { ad: true } } },
  });
  const urunHaritasi = new Map(urunler.map((u) => [u.id, u]));
  const stoklar = new Map(
    urunler
      // Minimum stok seçeneğinde teslimatı olmayan ürünlerden yalnızca aktif olanlar
      .filter((u) => urunIdleri.has(u.id) || u.aktif)
      .map((u) => [u.id, { mevcutStok: Number(u.mevcutStok), minStok: Number(u.minStok) }]),
  );

  const { satirlar, teslimatlar } = araliktakiIhtiyac(hesap, stoklar, f);

  const teslimatBilgileri = await db.teslimat.findMany({
    where: { id: { in: teslimatlar.map((t) => t.id) } },
    select: { id: true, musteriAdi: true, durum: true },
  });
  const tHaritasi = new Map(teslimatBilgileri.map((t) => [t.id, t]));
  const bugun = istanbulBugun();

  return {
    filtre: f,
    bugun,
    satirlar: satirlar.map((s) => {
      const u = urunHaritasi.get(s.urunId)!;
      return { ...s, urunNo: u.urunNo, ad: u.ad, birim: u.birim.kisaltma, kategori: u.kategori?.ad ?? null, minStok: Number(u.minStok) };
    }),
    teslimatlar: teslimatlar.map((t) => ({
      ...t,
      musteriAdi: tHaritasi.get(t.id)?.musteriAdi ?? "?",
      durum: tHaritasi.get(t.id)?.durum ?? "PLANLANDI",
      gecikmis: t.teslimTarihi < bugun,
      kalemler: t.kalemler.map((k) => {
        const u = urunHaritasi.get(k.urunId)!;
        return { ...k, urunNo: u.urunNo, ad: u.ad, birim: u.birim.kisaltma };
      }),
    })),
  };
}

export type UretimIhtiyaciSonucu = Awaited<ReturnType<typeof uretimIhtiyaci>>;
