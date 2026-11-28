// Excel bağlantı anahtarı yardımcıları (saf – test edilebilir)
import { createHash, randomBytes } from "node:crypto";

export function anahtarUret(): string {
  return `te_${randomBytes(24).toString("base64url")}`;
}

export function anahtarOzeti(anahtar: string): string {
  return createHash("sha256").update(anahtar).digest("hex");
}

/**
 * Authorization başlığından anahtarı çıkarır.
 * Excel (Power Query) "Temel" kimlik doğrulamasında kullanıcı adı yok sayılır, parola anahtardır.
 * "Bearer <anahtar>" da kabul edilir.
 */
export function basliktanAnahtar(baslik: string | null): string | null {
  if (!baslik) return null;
  const [tur, deger] = baslik.split(" ", 2);
  if (!deger) return null;
  if (tur.toLowerCase() === "bearer") return deger.trim() || null;
  if (tur.toLowerCase() !== "basic") return null;
  try {
    const cozulmus = Buffer.from(deger, "base64").toString("utf8");
    const i = cozulmus.indexOf(":");
    const parola = i >= 0 ? cozulmus.slice(i + 1) : "";
    return parola.trim() || null;
  } catch {
    return null;
  }
}
