// Türkçe karakterlere duyarsız arama: "tas" → "Taşlama", "celik" → "Çelik", "IŞIK" → "isik"
const HARITA: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

export function aramaNormalize(s: string): string {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/i̇/g, "i")
    .replace(/[çğıöşüâîû]/g, (c) => HARITA[c] ?? c);
}

function likeKacir(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** LIKE kalıbı: özel karakterler kaçırılır */
export function likeKalibi(s: string): string {
  return `%${likeKacir(aramaNormalize(s))}%`;
}

/**
 * Aramayı kelimelere böler; her kelime için eşleşmesi yeterli olan alternatif kalıpları döner.
 * Türkçe ünsüz yumuşaması: "matkap" → "matkabı", "kanat" → "kanadı", "ağaç" → "ağacı", "çelik" → "çeliği".
 * Bu yüzden 4+ harfli ve p/ç/t/k ile biten kelimelerde son harf olmadan da aranır.
 */
export function aramaKaliplari(q: string): string[][] {
  return aramaNormalize(q)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
    .map((k) => {
      const kaliplar = [`%${likeKacir(k)}%`];
      if (k.length >= 4 && /[pctkg]$/.test(k)) kaliplar.push(`%${likeKacir(k.slice(0, -1))}%`);
      return kaliplar;
    });
}
