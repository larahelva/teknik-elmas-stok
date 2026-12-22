// Ürünler sayfasındaki "Excel indir" düğmesi: güncel stok listesini (sayfadaki
// filtrelerle) tek tıkla .xlsx olarak indirir. Oturum açmış kullanıcı içindir;
// Excel'in kendiliğinden güncellenen bağlantısı ayrıca /api/excel/stok'ta.
import type { NextRequest } from "next/server";
import { izinGerekli } from "@/lib/auth/oturum";
import { istanbulBugun } from "@/lib/tarihAraligi";
import { denetimKaydet } from "@/server/denetim";
import { stokExcel } from "@/server/excelUretici";
import { stokSatirlari, urunFiltresiCoz, urunWhere } from "@/server/urunServisi";

export async function GET(req: NextRequest) {
  const ben = await izinGerekli("urun.goruntule");
  const f = urunFiltresiCoz(Object.fromEntries(req.nextUrl.searchParams));
  const satirlar = await stokSatirlari(await urunWhere(f));

  await denetimKaydet({
    islem: "DISA_AKTARMA",
    kullanici: ben,
    hedef: `Stok listesi (XLSX, ${satirlar.length} ürün)`,
    ayrinti: Object.fromEntries(
      Object.entries({ q: f.q, kategori: f.kategoriId, durum: f.durum }).filter(([, v]) => v),
    ) as Record<string, string>,
  });

  const xlsx = await stokExcel(satirlar, new Date());
  return new Response(new Uint8Array(xlsx), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="teknik-elmas-stok-${istanbulBugun()}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
