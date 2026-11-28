import { describe, expect, it } from "vitest";
import { GirisSiniri } from "@/lib/auth/girisSiniri";

describe("hatalı giriş sınırı", () => {
  it("5 hatalı denemeden sonra 5 dakika kilitler, sonra açar", async () => {
    let t = 1_000_000;
    const s = new GirisSiniri(() => t);
    for (let i = 0; i < 4; i++) await s.hataKaydet("a");
    expect(await s.engelliMi("a")).toBe(false);
    await s.hataKaydet("a");
    expect(await s.engelliMi("a")).toBe(true);
    expect(await s.engelliMi("b")).toBe(false);
    t += 5 * 60 * 1000 + 1;
    expect(await s.engelliMi("a")).toBe(false);
  });

  it("15 dakikadan eski hatalar sayılmaz", async () => {
    let t = 0;
    const s = new GirisSiniri(() => t);
    for (let i = 0; i < 4; i++) await s.hataKaydet("a");
    t += 16 * 60 * 1000;
    await s.hataKaydet("a");
    expect(await s.engelliMi("a")).toBe(false);
  });

  it("başarılı giriş sayacı sıfırlar", async () => {
    const s = new GirisSiniri(() => 0);
    for (let i = 0; i < 4; i++) await s.hataKaydet("a");
    await s.temizle("a");
    await s.hataKaydet("a");
    expect(await s.engelliMi("a")).toBe(false);
  });
});
