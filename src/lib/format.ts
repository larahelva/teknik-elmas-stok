// Türkiye saati ve Türkçe sayı biçimi
export const SAAT_DILIMI = "Europe/Istanbul";

const tarihSaatF = new Intl.DateTimeFormat("tr-TR", {
  timeZone: SAAT_DILIMI,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const tarihF = new Intl.DateTimeFormat("tr-TR", {
  timeZone: SAAT_DILIMI,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function tarihSaatBicimle(d: Date | string): string {
  return tarihSaatF.format(new Date(d));
}

export function tarihBicimle(d: Date | string): string {
  return tarihF.format(new Date(d));
}

/** Saatsiz takvim günü (DB'de @db.Date, UTC gece yarısı) – saat dilimi kaydırılmadan gösterilir. */
export function gunBicimle(d: Date | string): string {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(d));
}

type SayiLike = number | string | { toString(): string };

export function sayiBicimle(n: SayiLike, maksOndalik = 3): string {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: maksOndalik }).format(Number(n.toString()));
}
