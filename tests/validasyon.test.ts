import { describe, expect, it } from "vitest";
import { kullaniciAdiSemasi, sifreDegistirSemasi } from "@/lib/validasyon/kullanici";
import { sifreDogrula, sifreHashle } from "@/lib/auth/sifre";
import { sayiBicimle, tarihSaatBicimle, gunBicimle } from "@/lib/format";

describe("doğrulama", () => {
  it("kullanıcı adını küçük harfe çevirir, Türkçe harfleri reddeder", () => {
    expect(kullaniciAdiSemasi.parse("  Ayse.Kaya ")).toBe("ayse.kaya");
    expect(kullaniciAdiSemasi.safeParse("ayşe").success).toBe(false);
    expect(kullaniciAdiSemasi.safeParse("ab").success).toBe(false);
  });

  it("yeni şifre tekrarı eşleşmeli", () => {
    expect(sifreDegistirSemasi.safeParse({ mevcutSifre: "x", yeniSifre: "12345678", yeniSifreTekrar: "12345679" }).success).toBe(false);
    expect(sifreDegistirSemasi.safeParse({ mevcutSifre: "x", yeniSifre: "12345678", yeniSifreTekrar: "12345678" }).success).toBe(true);
  });
});

describe("şifre hash", () => {
  it("argon2 ile hashler ve doğrular", async () => {
    const h = await sifreHashle("gizli-sifre-123");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(await sifreDogrula(h, "gizli-sifre-123")).toBe(true);
    expect(await sifreDogrula(h, "yanlis")).toBe(false);
    expect(await sifreDogrula("bozuk-hash", "x")).toBe(false);
  });
});

describe("Türkçe biçimlendirme", () => {
  it("sayıları Türkçe biçimde gösterir", () => {
    expect(sayiBicimle(1234.5)).toBe("1.234,5");
    expect(sayiBicimle("1000")).toBe("1.000");
  });

  it("saati İstanbul saatine çevirir", () => {
    expect(tarihSaatBicimle(new Date("2026-01-15T21:30:00Z"))).toBe("16.01.2026 00:30");
  });

  it("saatsiz günü kaydırmadan gösterir", () => {
    expect(gunBicimle(new Date("2026-03-01T00:00:00Z"))).toBe("01.03.2026");
  });
});

import { aramaKaliplari, aramaNormalize, likeKalibi } from "@/lib/aramaMetni";

describe("Türkçe karakter duyarsız arama", () => {
  it("normalize eder", () => {
    expect(aramaNormalize("Taşlama ÇARKI")).toBe("taslama carki");
    expect(aramaNormalize("IŞIK İğne Ötü")).toBe("isik igne otu");
  });
  it("kelimelere böler ve ünsüz yumuşamasını hesaba katar", () => {
    expect(aramaKaliplari("Cam  MATKAP")).toEqual([["%cam%"], ["%matkap%", "%matka%"]]);
    expect(aramaKaliplari("ağaç")).toEqual([["%agac%", "%aga%"]]);
    expect(aramaKaliplari("  ")).toEqual([]);
  });
  it("LIKE özel karakterlerini kaçırır", () => {
    expect(likeKalibi("50%_a")).toBe("%50\\%\\_a%");
  });
});

import { oturumDurumu } from "@/lib/auth/oturumKurallari";

describe("oturum kuralları", () => {
  const simdi = new Date("2026-06-01T12:00:00Z");
  const iki = 2 * 60 * 60 * 1000;
  it("geçerli oturum", () => {
    expect(oturumDurumu({ bitis: new Date("2026-06-05T00:00:00Z"), sonErisim: new Date("2026-06-01T11:00:00Z") }, simdi, iki)).toBe("gecerli");
  });
  it("2 saatten uzun işlem yapılmazsa kapanır", () => {
    expect(oturumDurumu({ bitis: new Date("2026-06-05T00:00:00Z"), sonErisim: new Date("2026-06-01T09:59:00Z") }, simdi, iki)).toBe("bosta_kaldi");
  });
  it("süresi dolan oturum kapanır", () => {
    expect(oturumDurumu({ bitis: new Date("2026-06-01T11:59:00Z"), sonErisim: simdi }, simdi, iki)).toBe("suresi_doldu");
  });
});
