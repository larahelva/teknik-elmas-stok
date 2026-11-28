import "server-only";
import { db } from "@/lib/db";
import { gunMetni } from "@/server/teslimatServisi";
import type { TeslimatFormVerisi } from "./TeslimatFormu";

export async function teslimatFormVerisi(id: string): Promise<(TeslimatFormVerisi & { durumGercek: string }) | null> {
  const t = await db.teslimat.findUnique({
    where: { id },
    include: {
      kalemler: {
        include: { urun: { select: { id: true, urunNo: true, ad: true, mevcutStok: true, birim: { select: { kisaltma: true, ondalikIzinli: true } } } } },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!t) return null;
  return {
    id: t.id,
    musteriAdi: t.musteriAdi,
    teslimTarihi: gunMetni(t.teslimTarihi),
    durum: t.durum === "HAZIRLANIYOR" ? "HAZIRLANIYOR" : "PLANLANDI",
    durumGercek: t.durum,
    not: t.not ?? "",
    kalemler: t.kalemler.map((k) => ({
      miktar: k.miktar.toString(),
      urun: {
        id: k.urun.id,
        urunNo: k.urun.urunNo,
        ad: k.urun.ad,
        mevcutStok: k.urun.mevcutStok.toString(),
        birim: k.urun.birim.kisaltma,
        ondalikIzinli: k.urun.birim.ondalikIzinli,
      },
    })),
  };
}
