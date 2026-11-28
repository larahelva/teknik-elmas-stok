import type { Metadata } from "next";
import { izinGerekli } from "@/lib/auth/oturum";
import { izinVarMi } from "@/lib/auth/yetkiler";
import { db } from "@/lib/db";
import { StokEkrani } from "./StokEkrani";
import { HAREKET_SECIMI, seciliUrunYap, sonHareketYap, URUN_SECIMI } from "./veri";

export const metadata: Metadata = { title: "Stok giriş / çıkış" };

export default async function StokSayfasi({ searchParams }: PageProps<"/stok">) {
  const ben = await izinGerekli("stok.hareket");
  const { urun: urunId } = await searchParams;

  const [sonHareketler, baslangic] = await Promise.all([
    db.stokHareketi.findMany({ where: { kullaniciId: ben.id }, orderBy: { tarih: "desc" }, take: 5, select: HAREKET_SECIMI }),
    typeof urunId === "string" ? db.urun.findFirst({ where: { id: urunId, aktif: true }, select: URUN_SECIMI }) : null,
  ]);

  return (
    <>
      <h1 className="sr-only">Stok giriş / çıkış</h1>
      <StokEkrani
        // Aynı sayfaya farklı ?urun= ile gelinirse ekran sıfırlansın
        key={typeof urunId === "string" ? urunId : "bos"}
        sayimIzni={izinVarMi(ben, "stok.sayimDuzeltme")}
        baslangicUrunu={baslangic ? seciliUrunYap(baslangic) : null}
        sonHareketler={sonHareketler.map(sonHareketYap)}
      />
    </>
  );
}
