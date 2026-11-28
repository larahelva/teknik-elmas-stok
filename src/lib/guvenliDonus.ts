/** Girişten sonra yalnızca site içi bir adrese dönülür (açık yönlendirme engeli) */
export function guvenliDonus(donus: string | undefined | null): string {
  return donus && donus.startsWith("/") && !donus.startsWith("//") && !donus.startsWith("/\\") && !donus.startsWith("/giris") ? donus : "/";
}
