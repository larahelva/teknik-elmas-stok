import "server-only";
import path from "node:path";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { TESLIMAT_DURUM_ADLARI } from "@/lib/etiketler";
import { gunBicimle, sayiBicimle, tarihSaatBicimle } from "@/lib/format";
import type { UretimIhtiyaciSonucu } from "./uretimServisi";

const g = (s: string | null) => (s ? gunBicimle(`${s}T00:00:00Z`) : "-");
const aralikMetni = (v: UretimIhtiyaciSonucu) =>
  `${v.filtre.baslangic ? g(v.filtre.baslangic) : "Gecikenler dahil"} - ${g(v.filtre.bitis)}${v.filtre.minStokDahil ? " (minimum stok dahil)" : ""}`;

// ---------------------------------------------------------------- Excel

export async function uretimExcel(v: UretimIhtiyaciSonucu): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Teknik Elmas Stok";
  const baslikStili = (ws: ExcelJS.Worksheet, satir: number) => {
    ws.getRow(satir).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(satir).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF005AAA" } };
  };

  const ws = wb.addWorksheet("Üretim ihtiyacı");
  ws.addRow([`Üretim ihtiyacı · ${aralikMetni(v)} · Hazırlanma: ${tarihSaatBicimle(new Date())}`]).font = { bold: true, size: 12 };
  ws.addRow([]);
  const kolonlar = ["Ürün no", "Ürün adı", "Birim", "İhtiyaç", "Mevcut stok", "Önceki teslimatlara ayrılan", "Eksik", ...(v.filtre.minStokDahil ? ["Min. stok için"] : []), "Üretilecek", "İlk ihtiyaç", "İlk eksik"];
  ws.addRow(kolonlar);
  baslikStili(ws, 3);
  for (const s of v.satirlar) {
    ws.addRow([
      s.urunNo,
      s.ad,
      s.birim,
      s.ihtiyac,
      s.mevcutStok,
      s.oncekiAyrilan,
      s.eksik,
      ...(v.filtre.minStokDahil ? [s.minIcinGereken] : []),
      s.uretilecek,
      s.ilkIhtiyacTarihi ? new Date(`${s.ilkIhtiyacTarihi}T00:00:00Z`) : null,
      s.ilkEksikTarihi ? new Date(`${s.ilkEksikTarihi}T00:00:00Z`) : null,
    ]);
  }
  const genislik = [14, 40, 7, 11, 12, 14, 10, ...(v.filtre.minStokDahil ? [12] : []), 12, 12, 12];
  genislik.forEach((w, i) => {
    const c = ws.getColumn(i + 1);
    c.width = w;
    if (i >= 3 && i < genislik.length - 2) c.numFmt = "#,##0.###";
    if (i >= genislik.length - 2) c.numFmt = "dd.mm.yyyy";
  });
  ws.views = [{ state: "frozen", ySplit: 3 }];
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: kolonlar.length } };

  const ws2 = wb.addWorksheet("Teslimat bazında eksikler");
  ws2.addRow(["Teslim tarihi", "Müşteri", "Durum", "Ürün no", "Ürün adı", "Birim", "Gereken", "Karşılanan", "Eksik"]);
  baslikStili(ws2, 1);
  for (const t of v.teslimatlar) {
    for (const k of t.kalemler) {
      if (k.eksik <= 0) continue;
      ws2.addRow([new Date(`${t.teslimTarihi}T00:00:00Z`), t.musteriAdi, TESLIMAT_DURUM_ADLARI[t.durum], k.urunNo, k.ad, k.birim, k.ihtiyac, k.karsilanan, k.eksik]);
    }
  }
  [12, 28, 13, 14, 40, 7, 11, 11, 10].forEach((w, i) => (ws2.getColumn(i + 1).width = w));
  ws2.getColumn(1).numFmt = "dd.mm.yyyy";
  [7, 8, 9].forEach((c) => (ws2.getColumn(c).numFmt = "#,##0.###"));
  ws2.views = [{ state: "frozen", ySplit: 1 }];

  return Buffer.from(await wb.xlsx.writeBuffer());
}

// ---------------------------------------------------------------- PDF

const FONT_KLASORU = path.join(process.cwd(), "node_modules/@expo-google-fonts/noto-sans");
const FONT_NORMAL = path.join(FONT_KLASORU, "400Regular/NotoSans_400Regular.ttf");
const FONT_KALIN = path.join(FONT_KLASORU, "700Bold/NotoSans_700Bold.ttf");
const LOGO = path.join(process.cwd(), "public/marka/teknik-elmas-logo.png");

const MAVI = "#005aaa";
const KIRMIZI = "#b91c1c";
const GRI = "#64748b";

type Sutun = { baslik: string; genislik: number; sag?: boolean };

export function uretimPdf(v: UretimIhtiyaciSonucu): Promise<Buffer> {
  return new Promise((coz, reddet) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36, bufferPages: true, info: { Title: "Üretim ihtiyacı", Author: "Teknik Elmas Stok" } });
    const parcalar: Buffer[] = [];
    doc.on("data", (p: Buffer) => parcalar.push(p));
    doc.on("end", () => coz(Buffer.concat(parcalar)));
    doc.on("error", reddet);

    doc.registerFont("normal", FONT_NORMAL);
    doc.registerFont("kalin", FONT_KALIN);
    const sol = doc.page.margins.left;
    const sag = doc.page.width - doc.page.margins.right;
    const alt = () => doc.page.height - doc.page.margins.bottom - 20;

    // Başlık
    doc.image(LOGO, sol, 30, { height: 42 });
    doc.font("kalin").fontSize(18).fillColor("#0f172a").text("Üretim ihtiyacı", sol, 34, { width: sag - sol, align: "right" });
    doc.font("normal").fontSize(10).fillColor(GRI).text(aralikMetni(v), { width: sag - sol, align: "right" });
    doc.text(`Hazırlanma: ${tarihSaatBicimle(new Date())}`, { width: sag - sol, align: "right" });
    doc.moveTo(sol, 84).lineTo(sag, 84).strokeColor("#cbd5e1").lineWidth(1).stroke();
    doc.y = 96;

    const uretilecekler = v.satirlar.filter((s) => s.uretilecek > 0);
    const eksikTeslimatlar = v.teslimatlar.filter((t) => t.eksikVar);
    doc
      .font("normal")
      .fontSize(10)
      .fillColor("#0f172a")
      .text(
        `Açık teslimat: ${v.teslimatlar.length}   ·   Stok yetmeyen teslimat: ${eksikTeslimatlar.length}   ·   Üretilecek ürün çeşidi: ${uretilecekler.length}`,
        sol,
        doc.y,
      );
    doc.moveDown(0.8);

    // Tablo çizici (sayfa taşarsa başlığı yeni sayfada tekrarlar)
    function tablo(sutunlar: Sutun[], satirlar: { hucreler: string[]; vurgu?: number[] }[]) {
      const toplam = sutunlar.reduce((a, s) => a + s.genislik, 0);
      const olcek = (sag - sol) / toplam;
      const genislikler = sutunlar.map((s) => s.genislik * olcek);
      const baslikCiz = () => {
        const y = doc.y;
        doc.rect(sol, y, sag - sol, 18).fill(MAVI);
        let x = sol;
        doc.font("kalin").fontSize(8.5).fillColor("#ffffff");
        sutunlar.forEach((s, i) => {
          doc.text(s.baslik, x + 4, y + 5, { width: genislikler[i] - 8, align: s.sag ? "right" : "left", lineBreak: false });
          x += genislikler[i];
        });
        doc.y = y + 20;
      };
      baslikCiz();
      satirlar.forEach((satir, si) => {
        doc.font("normal").fontSize(9);
        const yukseklik = Math.max(...satir.hucreler.map((h, i) => doc.heightOfString(h, { width: genislikler[i] - 8 }))) + 6;
        if (doc.y + yukseklik > alt()) {
          doc.addPage();
          doc.y = doc.page.margins.top;
          baslikCiz();
        }
        const y = doc.y;
        if (si % 2 === 1) doc.rect(sol, y, sag - sol, yukseklik).fill("#f1f5f9");
        let x = sol;
        satir.hucreler.forEach((h, i) => {
          const vurgulu = satir.vurgu?.includes(i);
          doc
            .font(vurgulu ? "kalin" : "normal")
            .fontSize(9)
            .fillColor(vurgulu ? KIRMIZI : "#0f172a")
            .text(h, x + 4, y + 3, { width: genislikler[i] - 8, align: sutunlar[i].sag ? "right" : "left" });
          x += genislikler[i];
        });
        doc.y = y + yukseklik;
      });
      doc.moveDown(0.5);
    }

    doc.font("kalin").fontSize(13).fillColor("#0f172a").text("Üretilmesi gereken ürünler", sol, doc.y);
    doc.moveDown(0.4);
    if (uretilecekler.length === 0) {
      doc.font("normal").fontSize(10).fillColor(GRI).text("Mevcut stok bu aralıktaki bütün teslimatlara yetiyor; üretim gerekmiyor.");
      doc.moveDown();
    } else {
      const min = v.filtre.minStokDahil;
      const sutunlar: Sutun[] = [
        { baslik: "Ürün no", genislik: 70 },
        { baslik: "Ürün adı", genislik: 190 },
        { baslik: "Birim", genislik: 36 },
        { baslik: "İhtiyaç", genislik: 52, sag: true },
        { baslik: "Mevcut", genislik: 52, sag: true },
        { baslik: "Eksik", genislik: 52, sag: true },
        ...(min ? [{ baslik: "Min. stok için", genislik: 60, sag: true }] : []),
        { baslik: "Üretilecek", genislik: 62, sag: true },
        { baslik: "İlk ihtiyaç", genislik: 62 },
      ];
      tablo(
        sutunlar,
        uretilecekler.map((s) => ({
          hucreler: [
            s.urunNo,
            s.ad,
            s.birim,
            sayiBicimle(s.ihtiyac),
            sayiBicimle(s.mevcutStok),
            sayiBicimle(s.eksik),
            ...(min ? [sayiBicimle(s.minIcinGereken)] : []),
            sayiBicimle(s.uretilecek),
            g(s.ilkEksikTarihi ?? s.ilkIhtiyacTarihi),
          ],
          vurgu: [5, min ? 7 : 6].filter((i) => (i === 5 ? s.eksik > 0 : true)),
        })),
      );
    }

    if (eksikTeslimatlar.length > 0) {
      if (doc.y + 80 > alt()) {
        doc.addPage();
        doc.y = doc.page.margins.top;
      }
      doc.font("kalin").fontSize(13).fillColor("#0f172a").text("Teslimat bazında eksikler", sol, doc.y);
      doc.moveDown(0.4);
      tablo(
        [
          { baslik: "Teslim tarihi", genislik: 66 },
          { baslik: "Müşteri", genislik: 150 },
          { baslik: "Ürün", genislik: 210 },
          { baslik: "Gereken", genislik: 56, sag: true },
          { baslik: "Karşılanan", genislik: 62, sag: true },
          { baslik: "Eksik", genislik: 56, sag: true },
        ],
        eksikTeslimatlar.flatMap((t) =>
          t.kalemler
            .filter((k) => k.eksik > 0)
            .map((k) => ({
              hucreler: [g(t.teslimTarihi) + (t.gecikmis ? " (gecikmiş)" : ""), t.musteriAdi, `${k.ad} (${k.urunNo})`, sayiBicimle(k.ihtiyac), sayiBicimle(k.karsilanan), `${sayiBicimle(k.eksik)} ${k.birim}`],
              vurgu: [5],
            })),
        ),
      );
    }

    // Sayfa numaraları
    const sayfalar = doc.bufferedPageRange();
    for (let i = 0; i < sayfalar.count; i++) {
      doc.switchToPage(sayfalar.start + i);
      // Alt kenar boşluğuna yazarken pdfkit yeni sayfa açmasın
      const altBosluk = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc
        .font("normal")
        .fontSize(8)
        .fillColor(GRI)
        .text(`Teknik Elmas Stok · Sayfa ${i + 1} / ${sayfalar.count}`, sol, doc.page.height - altBosluk + 8, {
          width: sag - sol,
          align: "center",
          lineBreak: false,
        });
      doc.page.margins.bottom = altBosluk;
    }
    doc.end();
  });
}
