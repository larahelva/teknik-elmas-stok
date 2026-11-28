import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { hareketKaydet } from "@/server/stok/hareket";
import { StokHatasi } from "@/server/stok/hesap";
import { dbVar, temelVeri, temizle, testIstemcisi } from "./yardimci";

describe.skipIf(!dbVar)("stok hareketi (veritabanı)", () => {
  const db = testIstemcisi();
  let ctx: Awaited<ReturnType<typeof temelVeri>>;

  beforeEach(async () => {
    await temizle(db);
    ctx = await temelVeri(db);
  });
  afterAll(() => db.$disconnect());

  async function urun(stok = 0, birimId = ctx.adet.id) {
    const u = await db.urun.create({ data: { urunNo: `U-${Math.random()}`, ad: "Test ürünü", birimId } });
    if (stok > 0) await hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "GIRIS", miktar: stok });
    return u;
  }

  it("hareket ve stok güncellemesi birlikte yazılır", async () => {
    const u = await urun(10);
    const h = await hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "CIKIS", miktar: 3, aciklama: "  Sipariş 42 " });
    expect(h.oncekiStok.toString()).toBe("10");
    expect(h.sonrakiStok.toString()).toBe("7");
    expect(h.aciklama).toBe("Sipariş 42");
    const guncel = await db.urun.findUniqueOrThrow({ where: { id: u.id } });
    expect(guncel.mevcutStok.toString()).toBe("7");
  });

  it("yetersiz stokta hiçbir şey yazılmaz", async () => {
    const u = await urun(2);
    await expect(hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "CIKIS", miktar: 5 })).rejects.toBeInstanceOf(StokHatasi);
    expect((await db.urun.findUniqueOrThrow({ where: { id: u.id } })).mevcutStok.toString()).toBe("2");
    expect(await db.stokHareketi.count({ where: { urunId: u.id } })).toBe(1);
  });

  it("pasif ürüne hareket yapılamaz", async () => {
    const u = await urun(5);
    await db.urun.update({ where: { id: u.id }, data: { aktif: false } });
    await expect(hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "GIRIS", miktar: 1 })).rejects.toMatchObject({ kod: "URUN_PASIF" });
  });

  it("eşzamanlı çıkışlarda stok bozulmaz ve eksiye düşmez", async () => {
    const u = await urun(10);
    // 10 stoktan aynı anda 6 kez 2'şer çıkış: sadece 5'i başarılı olmalı
    const sonuclar = await Promise.allSettled(
      Array.from({ length: 6 }, () => hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "CIKIS", miktar: 2 })),
    );
    expect(sonuclar.filter((s) => s.status === "fulfilled")).toHaveLength(5);
    const red = sonuclar.filter((s) => s.status === "rejected");
    expect(red).toHaveLength(1);
    expect((red[0] as PromiseRejectedResult).reason).toMatchObject({ kod: "YETERSIZ_STOK" });

    expect((await db.urun.findUniqueOrThrow({ where: { id: u.id } })).mevcutStok.toString()).toBe("0");

    // Hareket zinciri tutarlı: her kaydın önceki stoğu bir öncekinin sonraki stoğu
    const hareketler = await db.stokHareketi.findMany({ where: { urunId: u.id }, orderBy: { tarih: "asc" } });
    const sirali = [...hareketler].sort((a, b) => Number(b.oncekiStok) - Number(a.oncekiStok));
    for (let i = 1; i < sirali.length; i++) expect(sirali[i].oncekiStok.toString()).toBe(sirali[i - 1].sonrakiStok.toString());
  });

  it("eşzamanlı giriş ve çıkışlarda son stok toplamla eşleşir", async () => {
    const u = await urun(100);
    const islemler = [
      ...Array.from({ length: 10 }, () => ({ tur: "GIRIS" as const, miktar: 3 })),
      ...Array.from({ length: 10 }, () => ({ tur: "CIKIS" as const, miktar: 5 })),
    ];
    await Promise.all(islemler.map((i) => hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, ...i })));
    expect((await db.urun.findUniqueOrThrow({ where: { id: u.id } })).mevcutStok.toString()).toBe("80");
  });

  it("kg ürününde ondalık çalışır", async () => {
    const u = await urun(0, ctx.kg.id);
    await hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "GIRIS", miktar: "12.345" });
    const h = await hareketKaydet(db, { urunId: u.id, kullaniciId: ctx.kullanici.id, tur: "SAYIM_DUZELTME", sayilanStok: "12" });
    expect(h.miktar.toString()).toBe("-0.345");
  });
});
