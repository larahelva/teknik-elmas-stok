// Miktar metnini sayıya çevirir. Hem "1.234,5" (Türkçe) hem "1234.5" kabul edilir.
// Virgül varsa: noktalar binlik ayırıcıdır. Virgül yoksa: nokta ondalık ayırıcıdır.
// Dönen değer normalize edilmiş metin ("1234.5") – kayan nokta hatası olmasın diye sayı değil.

export const MAKS_MIKTAR = 99_999_999_999; // Decimal(14,3) tam kısım sınırı
export const MAKS_ONDALIK = 3;

export type MiktarSonucu = { ok: true; deger: string } | { ok: false; hata: string };

export function miktarCoz(girdi: string | null | undefined): MiktarSonucu {
  let s = (girdi ?? "").trim().replace(/\s/g, "");
  if (!s) return { ok: false, hata: "Miktar gerekli." };
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return { ok: false, hata: "Geçerli bir sayı girin." };
  const [tam, ondalik = ""] = s.replace("-", "").split(".");
  if (ondalik.replace(/0+$/, "").length > MAKS_ONDALIK) return { ok: false, hata: `En fazla ${MAKS_ONDALIK} ondalık basamak girilebilir.` };
  if (Number(tam) > MAKS_MIKTAR) return { ok: false, hata: "Miktar çok büyük." };
  // baştaki sıfırları ve sondaki ondalık sıfırları at
  const n = s.startsWith("-") ? "-" : "";
  const tamTemiz = tam.replace(/^0+(?=\d)/, "");
  const ondTemiz = ondalik.replace(/0+$/, "");
  const deger = `${n}${tamTemiz}${ondTemiz ? `.${ondTemiz}` : ""}`;
  return { ok: true, deger: deger === "-0" ? "0" : deger };
}

export function tamSayiMi(deger: string): boolean {
  return !deger.includes(".");
}
