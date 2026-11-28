import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { veritabaniSiniri } from "@/server/girisSiniriDeposu";
import { dbVar, temizle, testIstemcisi } from "./yardimci";

describe.skipIf(!dbVar)("hatalı giriş sınırı (veritabanı)", () => {
  const db = testIstemcisi();
  const sinir = veritabaniSiniri(db);

  beforeEach(() => temizle(db));
  afterAll(() => db.$disconnect());

  it("5 hatadan sonra kilitler; başka anahtarı etkilemez; temizle açar", async () => {
    for (let i = 0; i < 4; i++) await sinir.hataKaydet("ip|a");
    expect(await sinir.engelliMi("ip|a")).toBe(false);
    await sinir.hataKaydet("ip|a");
    expect(await sinir.engelliMi("ip|a")).toBe(true);
    expect(await sinir.engelliMi("ip|b")).toBe(false);
    await sinir.temizle("ip|a");
    expect(await sinir.engelliMi("ip|a")).toBe(false);
  });

  it("aynı anda gelen hatalı denemelerin hepsi sayılır", async () => {
    await Promise.all(Array.from({ length: 5 }, () => sinir.hataKaydet("ip|c")));
    expect(await sinir.engelliMi("ip|c")).toBe(true);
  });
});
