import { describe, expect, it } from "vitest";
import { etkinIzinler, izinVarMi, TUM_IZINLER, VERILEBILIR_IZINLER, YALNIZ_YONETICI, type Izin } from "@/lib/auth/yetkiler";

const k = (rol: "YONETICI" | "CALISAN", ozel?: { aktif: boolean; izinler: string[] }) => ({ rol, izinler: etkinIzinler(rol, ozel) });

describe("yetkiler", () => {
  it("yönetici her zaman bütün izinlere sahiptir (özel set yok sayılır)", () => {
    const y = k("YONETICI", { aktif: true, izinler: [] });
    for (const izin of TUM_IZINLER) expect(izinVarMi(y, izin)).toBe(true);
  });

  it("çalışan varsayılanları: stok hareketi, ürün, teslimat durumu evet; raporlar ve yönetim hayır", () => {
    const c = k("CALISAN");
    for (const i of ["stok.hareket", "urun.goruntule", "urun.ekle", "urun.duzenle", "teslimat.goruntule", "teslimat.durumDegistir"] as Izin[]) {
      expect(izinVarMi(c, i)).toBe(true);
    }
    for (const i of ["kullanici.yonet", "urun.yonet", "teslimat.yonet", "stok.sayimDuzeltme", "tanim.yonet", "hareket.goruntule", "hareket.disaAktar", "uretim.goruntule", "denetim.goruntule", "excel.yonet"] as Izin[]) {
      expect(izinVarMi(c, i)).toBe(false);
    }
  });

  it("kişiye özel set: yalnızca seçilen izinler geçerli olur", () => {
    const c = k("CALISAN", { aktif: true, izinler: ["stok.hareket", "hareket.goruntule"] });
    expect(c.izinler.sort()).toEqual(["hareket.goruntule", "stok.hareket"]);
    expect(izinVarMi(c, "urun.goruntule")).toBe(false);
  });

  it("özel set kapalıysa kayıtlı izinler yok sayılır", () => {
    expect(k("CALISAN", { aktif: false, izinler: ["uretim.goruntule"] }).izinler).not.toContain("uretim.goruntule");
  });

  it("yönetim izinleri ve bilinmeyen izinler çalışana verilemez", () => {
    const c = k("CALISAN", { aktif: true, izinler: [...YALNIZ_YONETICI, "uydurma.izin", "stok.hareket"] });
    expect(c.izinler).toEqual(["stok.hareket"]);
    for (const i of YALNIZ_YONETICI) expect(VERILEBILIR_IZINLER).not.toContain(i);
  });
});
