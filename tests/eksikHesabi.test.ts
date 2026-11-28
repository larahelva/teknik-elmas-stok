import { describe, expect, it } from "vitest";
import { eksikHesapla, type EksikTeslimatGirdisi } from "@/server/uretim/eksikHesabi";

const t = (id: string, tarih: string, kalemler: [string, number][], olusturulma = "2026-01-01T00:00:00Z"): EksikTeslimatGirdisi => ({
  id,
  teslimTarihi: tarih,
  olusturulma: new Date(olusturulma),
  kalemler: kalemler.map(([urunId, miktar]) => ({ urunId, miktar })),
});

describe("eksik ürün hesabı", () => {
  it("stok yetiyorsa eksik yok", () => {
    const r = eksikHesapla(new Map([["A", 10]]), [t("t1", "2026-03-01", [["A", 4]]), t("t2", "2026-03-02", [["A", 6]])]);
    expect(r.teslimatlar.get("t1")!.eksikVar).toBe(false);
    expect(r.teslimatlar.get("t2")!.eksikVar).toBe(false);
    expect(r.urunler[0]).toMatchObject({ urunId: "A", toplamIhtiyac: 10, mevcutStok: 10, eksik: 0, ilkEksikTarihi: null });
  });

  it("stok tarih sırasıyla düşülür; geç tarihli teslimat eksik kalır", () => {
    // Girdi sırası karışık: hesap tarih sırasına göre yapılmalı
    const r = eksikHesapla(new Map([["A", 10]]), [t("gec", "2026-03-10", [["A", 8]]), t("erken", "2026-03-01", [["A", 5]])]);
    expect(r.teslimatlar.get("erken")!.kalemler[0]).toEqual({ urunId: "A", ihtiyac: 5, karsilanan: 5, eksik: 0 });
    expect(r.teslimatlar.get("gec")!.kalemler[0]).toEqual({ urunId: "A", ihtiyac: 8, karsilanan: 5, eksik: 3 });
    expect(r.urunler[0]).toMatchObject({ toplamIhtiyac: 13, eksik: 3, ilkIhtiyacTarihi: "2026-03-01", ilkEksikTarihi: "2026-03-10" });
  });

  it("aynı gün içinde önce oluşturulan teslimat önceliklidir", () => {
    const r = eksikHesapla(new Map([["A", 5]]), [
      t("ikinci", "2026-03-01", [["A", 5]], "2026-02-02T00:00:00Z"),
      t("birinci", "2026-03-01", [["A", 5]], "2026-02-01T00:00:00Z"),
    ]);
    expect(r.teslimatlar.get("birinci")!.eksikVar).toBe(false);
    expect(r.teslimatlar.get("ikinci")!.eksikVar).toBe(true);
  });

  it("stoğu olmayan ürün tamamen eksik; eksi stok sıfır sayılır", () => {
    const r = eksikHesapla(new Map([["A", -2]]), [t("t1", "2026-03-01", [["A", 3], ["B", 2]])]);
    const k = r.teslimatlar.get("t1")!.kalemler;
    expect(k.find((x) => x.urunId === "A")).toMatchObject({ eksik: 3 });
    expect(k.find((x) => x.urunId === "B")).toMatchObject({ eksik: 2 });
    expect(r.urunler.find((u) => u.urunId === "B")).toMatchObject({ mevcutStok: 0, eksik: 2, teslimatSayisi: 1 });
  });

  it("ondalık miktarlarda kayan nokta hatası olmaz; aynı ürün tekrarı birleşir", () => {
    const r = eksikHesapla(new Map([["kg", "0.3"]]), [t("t1", "2026-03-01", [["kg", 0.1], ["kg", 0.2]]), t("t2", "2026-03-02", [["kg", 0.1]])]);
    expect(r.teslimatlar.get("t1")!.kalemler).toEqual([{ urunId: "kg", ihtiyac: 0.3, karsilanan: 0.3, eksik: 0 }]);
    expect(r.teslimatlar.get("t2")!.kalemler[0].eksik).toBe(0.1);
    expect(r.urunler[0]).toMatchObject({ toplamIhtiyac: 0.4, eksik: 0.1, teslimatSayisi: 2 });
  });
});

import { araliktakiIhtiyac } from "@/server/uretim/eksikHesabi";

describe("tarih aralığına göre üretim ihtiyacı", () => {
  const stok = (m: Record<string, [number, number]>) => new Map(Object.entries(m).map(([k, [mevcut, min]]) => [k, { mevcutStok: mevcut, minStok: min }]));

  it("aralıktan önceki açık teslimat stoğu önce tüketir", () => {
    // Stok 10: 1 Mart'ta 6 (aralık dışı, önce), 10 Mart'ta 6 (aralıkta) → aralıkta 2 eksik
    const hesap = eksikHesapla(new Map([["A", 10]]), [t("once", "2026-03-01", [["A", 6]]), t("ic", "2026-03-10", [["A", 6]])]);
    const r = araliktakiIhtiyac(hesap, stok({ A: [10, 0] }), { baslangic: "2026-03-05", bitis: "2026-03-31", minStokDahil: false });
    expect(r.teslimatlar.map((x) => x.id)).toEqual(["ic"]);
    expect(r.satirlar[0]).toMatchObject({ urunId: "A", ihtiyac: 6, oncekiAyrilan: 6, eksik: 2, uretilecek: 2, ilkEksikTarihi: "2026-03-10" });
  });

  it("bitişten sonraki teslimatlar hesaba girmez", () => {
    const hesap = eksikHesapla(new Map([["A", 5]]), [t("ic", "2026-03-10", [["A", 3]])]);
    const r = araliktakiIhtiyac(hesap, stok({ A: [5, 0] }), { bitis: "2026-03-31", minStokDahil: false });
    expect(r.satirlar[0]).toMatchObject({ ihtiyac: 3, eksik: 0, uretilecek: 0 });
  });

  it("minimum stok seçeneği: teslimat sonrası minimuma tamamlama ve teslimatsız kritik ürünler", () => {
    const hesap = eksikHesapla(new Map([["A", 10]]), [t("ic", "2026-03-10", [["A", 8]])]);
    const r = araliktakiIhtiyac(hesap, stok({ A: [10, 5], B: [1, 4], C: [9, 2] }), { bitis: "2026-03-31", minStokDahil: true });
    const a = r.satirlar.find((s) => s.urunId === "A")!;
    expect(a).toMatchObject({ eksik: 0, minIcinGereken: 3, uretilecek: 3 }); // 10-8=2 kalır, min 5 → 3
    expect(r.satirlar.find((s) => s.urunId === "B")).toMatchObject({ ihtiyac: 0, minIcinGereken: 3, uretilecek: 3 });
    expect(r.satirlar.find((s) => s.urunId === "C")).toBeUndefined(); // ihtiyaç yok, minimumun üstünde
  });

  it("üretilmesi gerekenler en erken eksik tarihine göre önde sıralanır", () => {
    const hesap = eksikHesapla(new Map([["A", 0], ["B", 0], ["C", 9]]), [
      t("t1", "2026-03-20", [["A", 1]]),
      t("t2", "2026-03-05", [["B", 1]]),
      t("t3", "2026-03-01", [["C", 1]]),
    ]);
    const r = araliktakiIhtiyac(hesap, stok({ A: [0, 0], B: [0, 0], C: [9, 0] }), { bitis: "2026-03-31", minStokDahil: false });
    expect(r.satirlar.map((s) => s.urunId)).toEqual(["B", "A", "C"]);
  });
});
