import { describe, expect, it } from "vitest";
import { hareketHesapla, kritikMi, StokHatasi } from "@/server/stok/hesap";
import { miktarCoz } from "@/lib/miktar";

const hata = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    return e instanceof StokHatasi ? e.kod : "baska";
  }
  return "hata-yok";
};

describe("stok hesabı", () => {
  it("giriş stoğu artırır", () => {
    const h = hareketHesapla("10", { tur: "GIRIS", miktar: "5" }, false);
    expect(h.sonrakiStok.toString()).toBe("15");
    expect(h.miktar.toString()).toBe("5");
  });

  it("çıkış stoğu azaltır, tam sıfıra inebilir", () => {
    expect(hareketHesapla("10", { tur: "CIKIS", miktar: "10" }, false).sonrakiStok.toString()).toBe("0");
  });

  it("stok eksiye düşemez", () => {
    expect(hata(() => hareketHesapla("3", { tur: "CIKIS", miktar: "4" }, false))).toBe("YETERSIZ_STOK");
  });

  it("sıfır veya eksi miktar kabul edilmez", () => {
    expect(hata(() => hareketHesapla("3", { tur: "GIRIS", miktar: "0" }, false))).toBe("MIKTAR_GECERSIZ");
    expect(hata(() => hareketHesapla("3", { tur: "CIKIS", miktar: "-1" }, false))).toBe("MIKTAR_GECERSIZ");
  });

  it("ondalık sadece izin veren birimlerde kabul edilir", () => {
    expect(hata(() => hareketHesapla("3", { tur: "GIRIS", miktar: "1.5" }, false))).toBe("ONDALIK_YOK");
    expect(hareketHesapla("2.25", { tur: "GIRIS", miktar: "1.5" }, true).sonrakiStok.toString()).toBe("3.75");
  });

  it("ondalık hesapta kayan nokta hatası olmaz", () => {
    expect(hareketHesapla("0.1", { tur: "GIRIS", miktar: "0.2" }, true).sonrakiStok.toString()).toBe("0.3");
  });

  it("sayım düzeltmesi farkı işaretli kaydeder", () => {
    const azalan = hareketHesapla("10", { tur: "SAYIM_DUZELTME", sayilanStok: "7" }, false);
    expect(azalan.miktar.toString()).toBe("-3");
    expect(azalan.sonrakiStok.toString()).toBe("7");
    expect(hareketHesapla("10", { tur: "SAYIM_DUZELTME", sayilanStok: "12" }, false).miktar.toString()).toBe("2");
    expect(hata(() => hareketHesapla("10", { tur: "SAYIM_DUZELTME", sayilanStok: "10" }, false))).toBe("DEGISIKLIK_YOK");
    expect(hata(() => hareketHesapla("10", { tur: "SAYIM_DUZELTME", sayilanStok: "-1" }, false))).toBe("MIKTAR_GECERSIZ");
  });

  it("kritik: minimumun altı", () => {
    expect(kritikMi("4", "5")).toBe(true);
    expect(kritikMi("5", "5")).toBe(false);
    expect(kritikMi("0", "0")).toBe(false);
  });
});

describe("miktar metni çözümleme", () => {
  it.each([
    ["12", "12"],
    ["12,5", "12.5"],
    ["12.5", "12.5"],
    ["1.234,5", "1234.5"],
    [" 007 ", "7"],
    ["3,500", "3.5"],
    ["-2", "-2"],
  ])("%s → %s", (girdi, beklenen) => {
    expect(miktarCoz(girdi)).toEqual({ ok: true, deger: beklenen });
  });

  it.each(["", "abc", "1,2,3", "1.2345", "1e5"])("geçersiz: %s", (girdi) => {
    expect(miktarCoz(girdi).ok).toBe(false);
  });
});

import { miktarAdim, onizlemeStok } from "@/lib/miktarIslem";

describe("miktar düğmeleri ve önizleme", () => {
  it("+ ve − adımları", () => {
    expect(miktarAdim("1", 1)).toBe("2");
    expect(miktarAdim("2,5", 1)).toBe("3,5");
    expect(miktarAdim("0,1", 0.2)).toBe("0,3");
    expect(miktarAdim("1", -1)).toBe("0");
    expect(miktarAdim("0", -1)).toBe("0");
    expect(miktarAdim("abc", 1)).toBe("1");
  });

  it("kayıttan sonraki stok önizlemesi", () => {
    expect(onizlemeStok("10", "3", "CIKIS")).toBe(7);
    expect(onizlemeStok("10", "12", "CIKIS")).toBe(-2);
    expect(onizlemeStok("10", "2,5", "GIRIS")).toBe(12.5);
    expect(onizlemeStok("10", "8", "SAYIM_DUZELTME")).toBe(8);
    expect(onizlemeStok("10", "x", "GIRIS")).toBeNull();
  });
});
