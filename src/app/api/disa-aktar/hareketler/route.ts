import type { NextRequest } from "next/server";
import { izinGerekli } from "@/lib/auth/oturum";
import { csvOlustur, type CsvDeger } from "@/lib/csv";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { denetimKaydet } from "@/server/denetim";
import { HAREKET_BASLIKLARI, hareketlerExcel, hareketSatirDegerleri } from "@/server/excelUretici";
import { DISA_AKTARMA_SINIRI, disaAktarmaHareketleri, hareketFiltresiCoz, hareketFiltresiParametreleri } from "@/server/hareketServisi";
import { tarihSaatBicimle } from "@/lib/format";

export async function GET(req: NextRequest) {
  const ben = await izinGerekli("hareket.disaAktar");
  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const f = hareketFiltresiCoz(sp);
  const sonuc = await disaAktarmaHareketleri(f);

  if (sonuc.asildi) {
    return new Response(
      `Seçilen filtrelerde ${sonuc.toplam.toLocaleString("tr-TR")} hareket var; tek seferde en fazla ${DISA_AKTARMA_SINIRI.toLocaleString("tr-TR")} satır indirilebilir. Lütfen tarih aralığını daraltın.`,
      { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }

  await denetimKaydet({
    islem: "DISA_AKTARMA",
    kullanici: ben,
    hedef: `Stok hareketleri (${format.toUpperCase()}, ${sonuc.toplam} satır)`,
    ayrinti: Object.fromEntries(Object.entries(hareketFiltresiParametreleri(f)).filter(([, v]) => v)) as Record<string, string>,
  });

  const dosya = `stok-hareketleri-${istanbulBugun()}.${format}`;
  const ortak = {
    "Content-Disposition": `attachment; filename="${dosya}"`,
    "Cache-Control": "no-store",
  };

  if (format === "csv") {
    const csv = csvOlustur(
      HAREKET_BASLIKLARI,
      sonuc.hareketler.map((h) => {
        const d = hareketSatirDegerleri(h);
        // İlk sütun tarih; diğerleri metin/sayı
        return [tarihSaatBicimle(d[0]), ...(d.slice(1) as CsvDeger[])];
      }),
    );
    return new Response(csv, { headers: { ...ortak, "Content-Type": "text/csv; charset=utf-8" } });
  }

  const xlsx = await hareketlerExcel(sonuc.hareketler);
  return new Response(new Uint8Array(xlsx), {
    headers: { ...ortak, "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  });
}
