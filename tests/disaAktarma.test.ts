import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { csvHucre, csvOlustur } from "@/lib/csv";
import { anahtarOzeti, anahtarUret, basliktanAnahtar } from "@/lib/excelAnahtar";
import { istanbulBugun, istanbulDuvarSaati, istanbulGunBaslangici, istanbulGunSonu } from "@/lib/tarihAraligi";
import { stokExcel } from "@/server/excelUretici";

describe("İstanbul tarih aralığı", () => {
  it("gün başlangıcı İstanbul gece yarısıdır (UTC 21:00, önceki gün)", () => {
    expect(istanbulGunBaslangici("2026-03-15")?.toISOString()).toBe("2026-03-14T21:00:00.000Z");
  });
  it("bitiş tarihi gün sonuna kadar dahildir", () => {
    expect(istanbulGunSonu("2026-03-15")?.toISOString()).toBe("2026-03-15T21:00:00.000Z");
    expect(istanbulGunSonu("2026-12-31")?.toISOString()).toBe("2026-12-31T21:00:00.000Z");
  });
  it("geçersiz tarihleri reddeder", () => {
    expect(istanbulGunBaslangici("2026-02-30")).toBeNull();
    expect(istanbulGunBaslangici("15.03.2026")).toBeNull();
    expect(istanbulGunBaslangici(undefined)).toBeNull();
  });
  it("Excel için duvar saati ve bugün", () => {
    expect(istanbulDuvarSaati(new Date("2026-01-15T21:30:00Z")).toISOString()).toBe("2026-01-16T00:30:00.000Z");
    expect(istanbulBugun(new Date("2026-01-15T22:00:00Z"))).toBe("2026-01-16");
  });
});

describe("CSV", () => {
  it("Türkçe Excel biçimi: BOM, noktalı virgül, ondalık virgül", () => {
    const csv = csvOlustur(["Ad", "Miktar"], [["Seryum Oksit", 61.5]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("Ad;Miktar\r\nSeryum Oksit;61,5\r\n");
  });
  it("özel karakterleri tırnaklar", () => {
    expect(csvHucre('a;b "c"')).toBe('"a;b ""c"""');
    expect(csvHucre("satır\nsonu")).toBe('"satır\nsonu"');
  });
  it("formül enjeksiyonunu etkisizleştirir", () => {
    expect(csvHucre("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvHucre("+90 555")).toBe("'+90 555");
    expect(csvHucre("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvHucre(-3)).toBe("-3"); // sayılar etkilenmez
  });
});

describe("Excel bağlantı anahtarı", () => {
  it("üretilen anahtar tahmin edilemez uzunlukta ve özeti sabit", () => {
    const a = anahtarUret();
    expect(a).toMatch(/^te_[A-Za-z0-9_-]{32}$/);
    expect(anahtarUret()).not.toBe(a);
    expect(anahtarOzeti(a)).toHaveLength(64);
    expect(anahtarOzeti(a)).toBe(anahtarOzeti(a));
  });
  it("Temel kimlik doğrulamada parolayı anahtar olarak alır", () => {
    const b = `Basic ${Buffer.from("excel:te_abc123").toString("base64")}`;
    expect(basliktanAnahtar(b)).toBe("te_abc123");
    expect(basliktanAnahtar("Bearer te_xyz")).toBe("te_xyz");
    expect(basliktanAnahtar(`Basic ${Buffer.from("excel:").toString("base64")}`)).toBeNull();
    expect(basliktanAnahtar(null)).toBeNull();
    expect(basliktanAnahtar("Digest abc")).toBeNull();
  });
});

describe("canlı stok Excel dosyası", () => {
  it("Power Query'nin bulacağı 'Stok' tablosunu ve doğru değerleri içerir", async () => {
    const buf = await stokExcel(
      [
        { urunNo: "TE-1", barkod: "869", ad: "Matkap", kategori: "K", birim: "adet", mevcutStok: 3, minStok: 5, guncellenme: new Date("2026-01-15T09:00:00Z") },
        { urunNo: "HM-1", barkod: null, ad: "Toz", kategori: null, birim: "kg", mevcutStok: 12.5, minStok: 2, guncellenme: new Date("2026-01-15T09:00:00Z") },
      ],
      new Date("2026-01-15T10:00:00Z"),
    );
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const ws = wb.getWorksheet("Stok")!;
    expect(ws.getTables().map((t) => (t as unknown as { name?: string; table?: { name: string } }).table?.name ?? (t as unknown as { name: string }).name)).toContain("Stok");
    expect(ws.getRow(1).getCell(1).value).toBe("Ürün no");
    expect(ws.getRow(2).getCell(6).value).toBe(3);
    expect(ws.getRow(2).getCell(8).value).toBe("Evet");
    expect(ws.getRow(2).getCell(9).value).toBe(2);
    expect(ws.getRow(3).getCell(6).value).toBe(12.5);
    expect(ws.getRow(3).getCell(8).value).toBe("Hayır");
    // Tarih İstanbul saatiyle (12:00 → 12:00 + 0 değil; 09:00Z = 12:00 İstanbul)
    expect((ws.getRow(2).getCell(10).value as Date).toISOString()).toBe("2026-01-15T12:00:00.000Z");
  });
});
