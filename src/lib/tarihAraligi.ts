// Tarih filtresi yardımcıları (Europe/Istanbul). Türkiye 2016'dan beri yaz saati uygulamıyor
// ama sabit +03:00 varsaymak yerine farkı Intl ile hesaplıyoruz.
import { SAAT_DILIMI } from "./format";

const GUN = /^\d{4}-\d{2}-\d{2}$/;

/** Verilen anda İstanbul'un UTC'den farkı (dakika) */
function farkDakika(an: Date): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: SAAT_DILIMI,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(an)
      .map((x) => [x.type, x.value]),
  );
  const yerel = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((yerel - an.getTime()) / 60000);
}

/** "2026-03-15" → o günün İstanbul'daki başlangıcı (UTC Date). Geçersizse null. */
export function istanbulGunBaslangici(gun: string | undefined | null): Date | null {
  if (!gun || !GUN.test(gun)) return null;
  const [y, a, g] = gun.split("-").map(Number);
  const utcGeceYarisi = Date.UTC(y, a - 1, g);
  if (new Date(utcGeceYarisi).getUTCDate() !== g) return null; // 2026-02-30 gibi
  return new Date(utcGeceYarisi - farkDakika(new Date(utcGeceYarisi)) * 60000);
}

/** "2026-03-15" → ertesi günün İstanbul'daki başlangıcı (bitiş tarihi dahil olsun diye; < ile kullanılır) */
export function istanbulGunSonu(gun: string | undefined | null): Date | null {
  const b = istanbulGunBaslangici(gun);
  if (!b) return null;
  const [y, a, g] = gun!.split("-").map(Number);
  const ertesi = new Date(Date.UTC(y, a - 1, g + 1)).toISOString().slice(0, 10);
  return istanbulGunBaslangici(ertesi);
}

/** UTC anı, İstanbul'daki "duvar saati" değerleriyle bir Date'e çevirir (Excel hücresi için). */
export function istanbulDuvarSaati(an: Date): Date {
  return new Date(an.getTime() + farkDakika(an) * 60000);
}

/** Bugünün İstanbul'daki tarihi "YYYY-MM-DD" */
export function istanbulBugun(simdi = new Date()): string {
  return istanbulDuvarSaati(simdi).toISOString().slice(0, 10);
}
