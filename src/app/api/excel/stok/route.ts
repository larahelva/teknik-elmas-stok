// Canlı Excel bağlantısı: Excel → Veri → Web'den bu adrese bağlanır ve
// belirlenen aralıklarla güncel stok listesini çeker. Oturum çerezi yerine
// yöneticinin oluşturduğu iptal edilebilir anahtar kullanılır (Temel kimlik doğrulama).
import { db } from "@/lib/db";
import { anahtarOzeti, basliktanAnahtar } from "@/lib/excelAnahtar";
import { denetimKaydet } from "@/server/denetim";
import { stokExcel } from "@/server/excelUretici";
import { stokSatirlari } from "@/server/urunServisi";

const SON_KULLANIM_GUNCELLEME_MS = 5 * 60 * 1000;

function yetkisiz() {
  return new Response("Geçersiz veya iptal edilmiş Excel bağlantı anahtarı.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Teknik Elmas Stok", charset="UTF-8"', "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(req: Request) {
  const anahtar = basliktanAnahtar(req.headers.get("authorization"));
  // Anahtar hiç gönderilmediyse Excel kimlik bilgisi sorsun diye 401 (kayıt tutulmaz)
  if (!anahtar) return yetkisiz();

  const kayit = await db.excelAnahtari.findUnique({ where: { anahtarOzet: anahtarOzeti(anahtar) } });
  if (!kayit || kayit.iptalTarihi) {
    await denetimKaydet({ islem: "EXCEL_BAGLANTI_REDDEDILDI", hedef: kayit ? `İptal edilmiş anahtar: ${kayit.ad}` : "Bilinmeyen anahtar" });
    return yetkisiz();
  }

  const simdi = new Date();
  if (!kayit.sonKullanim || simdi.getTime() - kayit.sonKullanim.getTime() > SON_KULLANIM_GUNCELLEME_MS) {
    await db.excelAnahtari.update({ where: { id: kayit.id }, data: { sonKullanim: simdi } });
  }

  const xlsx = await stokExcel(await stokSatirlari({ aktif: true }), simdi);
  return new Response(new Uint8Array(xlsx), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="teknik-elmas-stok.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
