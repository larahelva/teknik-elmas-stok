import type { NextRequest } from "next/server";
import { izinGerekli } from "@/lib/auth/oturum";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { denetimKaydet } from "@/server/denetim";
import { uretimExcel, uretimPdf } from "@/server/uretim/uretimRapor";
import { uretimFiltresiCoz, uretimIhtiyaci, uretimParametreleri } from "@/server/uretim/uretimServisi";

export async function GET(req: NextRequest) {
  const ben = await izinGerekli("uretim.goruntule");
  const format = req.nextUrl.searchParams.get("format") === "pdf" ? "pdf" : "xlsx";
  const f = uretimFiltresiCoz(req.nextUrl.searchParams);
  const v = await uretimIhtiyaci(f);

  await denetimKaydet({
    islem: "DISA_AKTARMA",
    kullanici: ben,
    hedef: `Üretim ihtiyacı (${format.toUpperCase()}, ${v.satirlar.filter((s) => s.uretilecek > 0).length} ürün)`,
    ayrinti: Object.fromEntries(Object.entries(uretimParametreleri(f)).filter(([, d]) => d)) as Record<string, string>,
  });

  const dosya = `uretim-ihtiyaci-${istanbulBugun()}.${format}`;
  const govde = format === "pdf" ? await uretimPdf(v) : await uretimExcel(v);
  return new Response(new Uint8Array(govde), {
    headers: {
      "Content-Type": format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      // PDF tarayıcıda açılsın (yazdırılabilir), Excel indirilsin
      "Content-Disposition": `${format === "pdf" ? "inline" : "attachment"}; filename="${dosya}"`,
      "Cache-Control": "no-store",
    },
  });
}
