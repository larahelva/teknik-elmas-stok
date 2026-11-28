// Türkçe Excel ile uyumlu CSV: UTF-8 BOM, ";" ayırıcı, ondalıkta virgül.

/** Excel'de formül olarak çalıştırılabilecek hücreleri etkisizleştir (CSV/formül enjeksiyonu). */
function formulEtkisiz(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export type CsvDeger = string | number | null | undefined;

export function csvHucre(d: CsvDeger): string {
  if (d === null || d === undefined) return "";
  const s = typeof d === "number" ? String(d).replace(".", ",") : formulEtkisiz(d);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csvOlustur(basliklar: string[], satirlar: CsvDeger[][]): string {
  const satir = (h: CsvDeger[]) => h.map(csvHucre).join(";");
  return "﻿" + [satir(basliklar), ...satirlar.map(satir)].join("\r\n") + "\r\n";
}
