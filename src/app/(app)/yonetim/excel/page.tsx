import type { Metadata } from "next";
import { headers } from "next/headers";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { tarihSaatBicimle } from "@/lib/format";
import { IptalDugmesi, KopyalanabilirMetin, YeniAnahtarFormu } from "./formlar";

export const metadata: Metadata = { title: "Excel bağlantısı" };

export default async function ExcelBaglantisiSayfasi() {
  await izinGerekli("excel.yonet");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "sunucu-adresi";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const adres = `${proto}://${host}/api/excel/stok`;
  const anahtarlar = await db.excelAnahtari.findMany({
    orderBy: [{ iptalTarihi: { sort: "asc", nulls: "first" } }, { olusturulma: "desc" }],
    include: { olusturan: { select: { adSoyad: true } } },
  });

  return (
    <>
      <SayfaBasligi
        baslik="Canlı Excel bağlantısı"
        aciklama="Excel dosyası, güncel stok listesini bu sunucudan kendiliğinden çeker. Stok değiştikçe Excel’deki tablo da güncellenir."
      />
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-6">
          <Kart baslik="1. Anahtar oluşturun">
            <YeniAnahtarFormu />
          </Kart>
          <Kart baslik="Anahtarlar">
            {anahtarlar.length === 0 ? (
              <p className="text-slate-500">Henüz anahtar yok.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {anahtarlar.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium ${a.iptalTarihi ? "text-slate-400 line-through" : ""}`}>{a.ad}</p>
                      <p className="text-sm text-slate-500">
                        {a.olusturan.adSoyad} · {tarihSaatBicimle(a.olusturulma)} · Son kullanım:{" "}
                        {a.sonKullanim ? tarihSaatBicimle(a.sonKullanim) : "hiç"}
                      </p>
                    </div>
                    {a.iptalTarihi ? <Rozet>İptal edildi</Rozet> : <IptalDugmesi id={a.id} ad={a.ad} />}
                  </li>
                ))}
              </ul>
            )}
          </Kart>
        </div>

        <Kart baslik="2. Excel’de bağlanın">
          <div className="space-y-4 text-slate-700">
            <KopyalanabilirMetin etiket="Bağlantı adresi" metin={adres} />
            <ol className="list-decimal space-y-2 pl-5">
              <li>
                Excel’de <strong>Veri → Web’den</strong> (Data → From Web) seçin ve yukarıdaki adresi yapıştırın.
              </li>
              <li>
                Kimlik bilgisi sorulunca soldan <strong>Temel</strong> (Basic) seçin. Kullanıcı adına <code>excel</code>, parolaya
                oluşturduğunuz <strong>anahtarı</strong> yazın. “Bu ayarları uygula” düzeyini adresin tamamı olarak bırakın.
              </li>
              <li>
                Gezginde <strong>Stok</strong> tablosunu seçip <strong>Yükle</strong>’ye basın.
              </li>
              <li>
                Tabloya sağ tıklayın → <strong>Tablo → Dış Veri Özellikleri</strong> (veya Veri → Sorgular ve Bağlantılar → sorguya sağ tık →
                Özellikler): <strong>“Her 1 dakikada bir yenile”</strong> ve <strong>“Dosyayı açarken verileri yenile”</strong>yi işaretleyin.
              </li>
            </ol>
            <p className="rounded-lg bg-slate-50 p-3 text-sm">
              Tablo sütunları: ürün no, barkod, ad, kategori, birim, mevcut stok, minimum stok, kritik mi, eksik miktar, son değişiklik ve
              verinin çekildiği zaman. Yalnızca aktif ürünler gelir.
            </p>
            <p className="text-sm text-slate-500">
              Güvenlik: Anahtarı bilen biri stok listesini okuyabilir (değiştiremez). Her bilgisayar için ayrı anahtar oluşturun; bir
              bilgisayar artık kullanılmıyorsa anahtarını iptal edin. Geçersiz anahtarla yapılan denemeler denetim kayıtlarına düşer.
            </p>
          </div>
        </Kart>
      </div>
    </>
  );
}
