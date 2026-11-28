import "server-only";
import ExcelJS from "exceljs";
import { HAREKET_TURU_ADLARI } from "@/lib/etiketler";
import { istanbulDuvarSaati } from "@/lib/tarihAraligi";
import type { HAREKET_LISTE_SECIMI } from "./hareketServisi";
import type { Prisma } from "@/generated/prisma/client";

type HareketSatiri = Prisma.StokHareketiGetPayload<{ select: typeof HAREKET_LISTE_SECIMI }>;

const MIKTAR_BICIMI = "#,##0.###";
const TARIH_BICIMI = "dd.mm.yyyy hh:mm";

function sayfaHazirla(ws: ExcelJS.Worksheet) {
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF005AAA" } };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

function yeniKitap() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Teknik Elmas Stok";
  wb.created = new Date();
  return wb;
}

export const HAREKET_BASLIKLARI = [
  "Tarih",
  "Ürün no",
  "Ürün adı",
  "İşlem",
  "Miktar",
  "Birim",
  "Önceki stok",
  "Sonraki stok",
  "İşlemi yapan",
  "Açıklama",
  "Teslimat",
];

export function hareketSatirDegerleri(h: HareketSatiri) {
  return [
    h.tarih,
    h.urun.urunNo,
    h.urun.ad,
    HAREKET_TURU_ADLARI[h.tur],
    // Çıkışlar eksi işaretli: toplam alındığında net değişim çıksın
    h.tur === "CIKIS" ? -Number(h.miktar) : Number(h.miktar),
    h.urun.birim.kisaltma,
    Number(h.oncekiStok),
    Number(h.sonrakiStok),
    h.kullanici.adSoyad,
    h.aciklama ?? "",
    h.teslimat?.musteriAdi ?? "",
  ] as const;
}

export async function hareketlerExcel(hareketler: HareketSatiri[]): Promise<Buffer> {
  const wb = yeniKitap();
  const ws = wb.addWorksheet("Stok hareketleri");
  ws.columns = [
    { header: HAREKET_BASLIKLARI[0], width: 17, style: { numFmt: TARIH_BICIMI } },
    { header: HAREKET_BASLIKLARI[1], width: 14 },
    { header: HAREKET_BASLIKLARI[2], width: 40 },
    { header: HAREKET_BASLIKLARI[3], width: 17 },
    { header: HAREKET_BASLIKLARI[4], width: 11, style: { numFmt: MIKTAR_BICIMI } },
    { header: HAREKET_BASLIKLARI[5], width: 7 },
    { header: HAREKET_BASLIKLARI[6], width: 12, style: { numFmt: MIKTAR_BICIMI } },
    { header: HAREKET_BASLIKLARI[7], width: 12, style: { numFmt: MIKTAR_BICIMI } },
    { header: HAREKET_BASLIKLARI[8], width: 20 },
    { header: HAREKET_BASLIKLARI[9], width: 35 },
    { header: HAREKET_BASLIKLARI[10], width: 25 },
  ];
  for (const h of hareketler) {
    const d = hareketSatirDegerleri(h);
    ws.addRow([istanbulDuvarSaati(d[0]), ...d.slice(1)]);
  }
  sayfaHazirla(ws);
  ws.autoFilter = { from: "A1", to: { row: 1, column: HAREKET_BASLIKLARI.length } };
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export type StokSatiri = {
  urunNo: string;
  barkod: string | null;
  ad: string;
  kategori: string | null;
  birim: string;
  mevcutStok: number;
  minStok: number;
  guncellenme: Date;
};

/** Canlı Excel bağlantısı için stok listesi: Power Query'nin tanıdığı "Stok" adlı bir tablo içerir. */
export async function stokExcel(satirlar: StokSatiri[], olusturulma: Date): Promise<Buffer> {
  const wb = yeniKitap();
  const ws = wb.addWorksheet("Stok");
  ws.addTable({
    name: "Stok",
    ref: "A1",
    headerRow: true,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: [
      { name: "Ürün no", filterButton: true },
      { name: "Barkod", filterButton: true },
      { name: "Ürün adı", filterButton: true },
      { name: "Kategori", filterButton: true },
      { name: "Birim", filterButton: true },
      { name: "Mevcut stok", filterButton: true },
      { name: "Minimum stok", filterButton: true },
      { name: "Kritik", filterButton: true },
      { name: "Eksik miktar", filterButton: true },
      { name: "Son değişiklik", filterButton: true },
      { name: "Veri zamanı", filterButton: true },
    ],
    rows: satirlar.map((s) => {
      const kritik = s.mevcutStok < s.minStok;
      return [
        s.urunNo,
        s.barkod ?? "",
        s.ad,
        s.kategori ?? "",
        s.birim,
        s.mevcutStok,
        s.minStok,
        kritik ? "Evet" : "Hayır",
        kritik ? Math.round((s.minStok - s.mevcutStok) * 1000) / 1000 : 0,
        istanbulDuvarSaati(s.guncellenme),
        istanbulDuvarSaati(olusturulma),
      ];
    }),
  });
  const genislik = [14, 16, 40, 22, 8, 13, 13, 8, 13, 17, 17];
  genislik.forEach((w, i) => (ws.getColumn(i + 1).width = w));
  [6, 7, 9].forEach((c) => (ws.getColumn(c).numFmt = MIKTAR_BICIMI));
  [10, 11].forEach((c) => (ws.getColumn(c).numFmt = TARIH_BICIMI));
  ws.views = [{ state: "frozen", ySplit: 1 }];
  return Buffer.from(await wb.xlsx.writeBuffer());
}
