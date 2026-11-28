import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { uretimExcel, uretimPdf } from "@/server/uretim/uretimRapor";
import type { UretimIhtiyaciSonucu } from "@/server/uretim/uretimServisi";

const ornek: UretimIhtiyaciSonucu = {
  filtre: { bitis: "2026-03-31", minStokDahil: true },
  bugun: "2026-03-01",
  satirlar: [
    {
      urunId: "a", urunNo: "TE-1", ad: "Kenar Taşlama Çarkı Ø150 – şğıİÖÜç", birim: "adet", kategori: null, minStok: 5,
      ihtiyac: 12, mevcutStok: 9, oncekiAyrilan: 0, eksik: 3, minIcinGereken: 5, uretilecek: 8,
      ilkIhtiyacTarihi: "2026-03-10", ilkEksikTarihi: "2026-03-10", teslimatSayisi: 1,
    },
  ],
  teslimatlar: [
    {
      id: "t", teslimTarihi: "2026-03-10", eksikVar: true, musteriAdi: "Özvardar Cam", durum: "PLANLANDI", gecikmis: false,
      kalemler: [{ urunId: "a", ihtiyac: 12, karsilanan: 9, eksik: 3, urunNo: "TE-1", ad: "Kenar Taşlama Çarkı", birim: "adet" }],
    },
  ],
};

describe("üretim ihtiyacı raporları", () => {
  it("PDF üretir (gömülü Türkçe yazı tipiyle)", async () => {
    const pdf = await uretimPdf(ornek);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.toString("latin1")).toContain("NotoSans");
    // Tek sayfa (alt bilgi yeni sayfa açmamalı)
    expect((pdf.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length).toBe(1);
  });

  it("Excel'de iki sayfa ve doğru değerler", async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await uretimExcel(ornek)) as unknown as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(["Üretim ihtiyacı", "Teslimat bazında eksikler"]);
    const satir = wb.getWorksheet("Üretim ihtiyacı")!.getRow(4).values as unknown[];
    expect(satir.slice(1, 10)).toEqual(["TE-1", "Kenar Taşlama Çarkı Ø150 – şğıİÖÜç", "adet", 12, 9, 0, 3, 5, 8]);
    expect(wb.getWorksheet("Teslimat bazında eksikler")!.getRow(2).getCell(9).value).toBe(3);
  });
});
