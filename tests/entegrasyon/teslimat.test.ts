import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { hareketKaydet } from "@/server/stok/hareket";
import { TeslimatHatasi, teslimEt } from "@/server/teslimat/teslimEt";
import { dbVar, temelVeri, temizle, testIstemcisi } from "./yardimci";

describe.skipIf(!dbVar)("teslim edildi → stok çıkışı (veritabanı)", () => {
  const db = testIstemcisi();
  let ctx: Awaited<ReturnType<typeof temelVeri>>;

  beforeEach(async () => {
    await temizle(db);
    ctx = await temelVeri(db);
  });
  afterAll(() => db.$disconnect());

  async function urun(no: string, stok: number) {
    const u = await db.urun.create({ data: { urunNo: no, ad: `Ürün ${no}`, birimId: ctx.adet.id } });
    if (stok > 0) await hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "GIRIS", miktar: stok });
    return u;
  }

  async function teslimat(kalemler: [string, number][], durum: "PLANLANDI" | "IPTAL" = "PLANLANDI") {
    return db.teslimat.create({
      data: {
        musteriAdi: "Cam A.Ş.",
        teslimTarihi: new Date("2026-03-01T00:00:00Z"),
        durum,
        olusturanId: ctx.kullanici.id,
        kalemler: { create: kalemler.map(([urunId, miktar]) => ({ urunId, miktar })) },
      },
    });
  }

  const stok = async (id: string) => (await db.urun.findUniqueOrThrow({ where: { id } })).mevcutStok.toString();

  it("bütün kalemler için çıkış yapar, teslimatı bağlar ve durumu günceller", async () => {
    const a = await urun("A", 10);
    const b = await urun("B", 5);
    const t = await teslimat([[a.id, 4], [b.id, 5]]);
    const r = await teslimEt(db, t.id, ctx.kullanici.id);
    expect(r.hareketSayisi).toBe(2);
    expect(await stok(a.id)).toBe("6");
    expect(await stok(b.id)).toBe("0");
    const g = await db.teslimat.findUniqueOrThrow({ where: { id: t.id }, include: { hareketler: true } });
    expect(g.durum).toBe("TESLIM_EDILDI");
    expect(g.teslimEdilmeTarihi).not.toBeNull();
    expect(g.hareketler).toHaveLength(2);
    expect(g.hareketler.every((h) => h.tur === "CIKIS" && h.aciklama === "Teslimat: Cam A.Ş.")).toBe(true);
  });

  it("bir ürünün stoğu yetmezse hiçbir çıkış yapılmaz (hepsi ya da hiçbiri)", async () => {
    const a = await urun("A", 10);
    const b = await urun("B", 2);
    const t = await teslimat([[a.id, 4], [b.id, 5]]);
    await expect(teslimEt(db, t.id, ctx.kullanici.id)).rejects.toThrow(/Ürün B.*stok yetersiz/);
    expect(await stok(a.id)).toBe("10");
    expect(await stok(b.id)).toBe("2");
    expect((await db.teslimat.findUniqueOrThrow({ where: { id: t.id } })).durum).toBe("PLANLANDI");
    expect(await db.stokHareketi.count({ where: { teslimatId: t.id } })).toBe(0);
  });

  it("aynı teslimat aynı anda iki kez teslim edilemez (stok bir kez düşer)", async () => {
    const a = await urun("A", 10);
    const t = await teslimat([[a.id, 3]]);
    const sonuclar = await Promise.allSettled([teslimEt(db, t.id, ctx.kullanici.id), teslimEt(db, t.id, ctx.kullanici.id)]);
    expect(sonuclar.filter((s) => s.status === "fulfilled")).toHaveLength(1);
    const red = sonuclar.find((s) => s.status === "rejected") as PromiseRejectedResult;
    expect(red.reason).toBeInstanceOf(TeslimatHatasi);
    expect(await stok(a.id)).toBe("7");
  });

  it("iptal edilmiş teslimat teslim edilemez", async () => {
    const a = await urun("A", 10);
    const t = await teslimat([[a.id, 3]], "IPTAL");
    await expect(teslimEt(db, t.id, ctx.kullanici.id)).rejects.toThrow(/İptal edilmiş/);
    expect(await stok(a.id)).toBe("10");
  });

  it("iki teslimat aynı ürünü aynı anda düşerse stok eksiye düşmez", async () => {
    const a = await urun("A", 5);
    const t1 = await teslimat([[a.id, 3]]);
    const t2 = await teslimat([[a.id, 3]]);
    const s = await Promise.allSettled([teslimEt(db, t1.id, ctx.kullanici.id), teslimEt(db, t2.id, ctx.kullanici.id)]);
    expect(s.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await stok(a.id)).toBe("2");
  });
});
