import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  base32Coz,
  base32Kodla,
  kurtarmaKodlariUret,
  kurtarmaKoduOzeti,
  otpauthAdresi,
  sirCoz,
  sirSifrele,
  totpDogrula,
  totpKodu,
  yeniSir,
  zamanAdimi,
  yoneticiIcinZorunlu,
} from "@/lib/auth/ikiAdim";

// RFC 6238 Ek B: SHA1 anahtarı "12345678901234567890" (8 haneli değerlerin son 6 hanesi)
const RFC_SIR = base32Kodla(Buffer.from("12345678901234567890"));

describe("base32", () => {
  it("RFC anahtarını doğru kodlar ve geri çözer", () => {
    expect(RFC_SIR).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(base32Coz(RFC_SIR).toString()).toBe("12345678901234567890");
  });
  it("rastgele veride gidiş-dönüş", () => {
    for (let i = 0; i < 20; i++) {
      const b = randomBytes(20);
      expect(base32Coz(base32Kodla(b)).equals(b)).toBe(true);
    }
  });
  it("boşluk ve küçük harfi tolere eder", () => {
    expect(base32Coz("gezd gnbv").equals(base32Coz("GEZDGNBV"))).toBe(true);
  });
});

describe("TOTP (RFC 6238 test değerleri)", () => {
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
  ])("t=%i → %s", (sn, kod) => {
    expect(totpKodu(RFC_SIR, zamanAdimi(sn * 1000))).toBe(kod);
  });
});

describe("totpDogrula", () => {
  const sir = yeniSir();
  const simdi = 1_800_000_000_000;
  const adim = zamanAdimi(simdi);

  it("güncel kodu kabul eder ve adımı döndürür", () => {
    expect(totpDogrula(sir, totpKodu(sir, adim), simdi)).toBe(adim);
  });
  it("±30 sn saat farkını tolere eder, daha fazlasını kabul etmez", () => {
    expect(totpDogrula(sir, totpKodu(sir, adim - 1), simdi)).toBe(adim - 1);
    expect(totpDogrula(sir, totpKodu(sir, adim + 1), simdi)).toBe(adim + 1);
    expect(totpDogrula(sir, totpKodu(sir, adim - 2), simdi)).toBeNull();
  });
  it("aynı kod (ya da daha eski adım) ikinci kez kabul edilmez", () => {
    const kod = totpKodu(sir, adim);
    expect(totpDogrula(sir, kod, simdi, adim)).toBeNull();
    expect(totpDogrula(sir, totpKodu(sir, adim - 1), simdi, adim - 1 + 1)).toBeNull();
  });
  it("biçimsiz ve yanlış kodları reddeder", () => {
    expect(totpDogrula(sir, "", simdi)).toBeNull();
    expect(totpDogrula(sir, "12345", simdi)).toBeNull();
    expect(totpDogrula(sir, "abcdef", simdi)).toBeNull();
    const dogru = totpKodu(sir, adim);
    const yanlis = String((Number(dogru) + 1) % 1_000_000).padStart(6, "0");
    expect(totpDogrula(sir, yanlis, simdi)).toBeNull();
  });
  it("arada boşluk olan kodu kabul eder (123 456)", () => {
    const kod = totpKodu(sir, adim);
    expect(totpDogrula(sir, `${kod.slice(0, 3)} ${kod.slice(3)}`, simdi)).toBe(adim);
  });
});

describe("kurtarma kodları", () => {
  it("10 adet, XXXX-XXXX biçiminde ve benzersiz", () => {
    const k = kurtarmaKodlariUret();
    expect(k).toHaveLength(10);
    expect(new Set(k).size).toBe(10);
    for (const kod of k) expect(kod).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
  });
  it("özet, büyük/küçük harf ve tireden bağımsız", () => {
    expect(kurtarmaKoduOzeti("abcd-efgh")).toBe(kurtarmaKoduOzeti("ABCDEFGH"));
    expect(kurtarmaKoduOzeti(" ABCD EFGH ")).toBe(kurtarmaKoduOzeti("ABCD-EFGH"));
  });
});

describe("gizli anahtar şifreleme", () => {
  const onceki = process.env.GIZLI_ANAHTAR;
  beforeAll(() => {
    process.env.GIZLI_ANAHTAR = randomBytes(32).toString("hex");
  });
  afterAll(() => {
    process.env.GIZLI_ANAHTAR = onceki;
  });

  it("gidiş-dönüş; her şifrelemede farklı çıktı", () => {
    const sir = yeniSir();
    const a = sirSifrele(sir);
    const b = sirSifrele(sir);
    expect(a).not.toBe(b);
    expect(a).not.toContain(sir);
    expect(sirCoz(a)).toBe(sir);
  });
  it("değiştirilmiş veri çözülemez", () => {
    const parcalar = sirSifrele(yeniSir()).split(".");
    parcalar[3] = parcalar[3].slice(0, -2) + (parcalar[3].endsWith("AA") ? "BB" : "AA");
    expect(() => sirCoz(parcalar.join("."))).toThrow();
  });
  it("başka anahtarla çözülemez", () => {
    const s = sirSifrele(yeniSir());
    process.env.GIZLI_ANAHTAR = randomBytes(32).toString("hex");
    expect(() => sirCoz(s)).toThrow();
  });
  it("anahtar yoksa açık hata verir", () => {
    process.env.GIZLI_ANAHTAR = "";
    expect(() => sirSifrele("X")).toThrow(/GIZLI_ANAHTAR/);
  });
});

describe("otpauth adresi ve zorunluluk", () => {
  it("uygulama adı ve kullanıcı adı doğru kodlanır", () => {
    const a = otpauthAdresi("ABC", "ayse.kaya");
    expect(a.startsWith("otpauth://totp/Teknik%20Elmas%20Stok%3Aayse.kaya?")).toBe(true);
    expect(a).toContain("secret=ABC");
    expect(a).toContain("issuer=Teknik%20Elmas%20Stok");
  });
  it("IKI_ADIM_YONETICI_ZORUNLU ayarı", () => {
    const onceki = process.env.IKI_ADIM_YONETICI_ZORUNLU;
    process.env.IKI_ADIM_YONETICI_ZORUNLU = "evet";
    expect(yoneticiIcinZorunlu()).toBe(true);
    process.env.IKI_ADIM_YONETICI_ZORUNLU = "hayir";
    expect(yoneticiIcinZorunlu()).toBe(false);
    process.env.IKI_ADIM_YONETICI_ZORUNLU = onceki;
  });
});
