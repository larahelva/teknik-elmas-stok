// Sunucu ve istemci bileşenlerinde kullanılabilen buton sınıfları
export type Varyant = "birincil" | "ikincil" | "tehlike" | "hayalet" | "basari";
export type Boyut = "kucuk" | "normal" | "buyuk";

const VARYANT: Record<Varyant, string> = {
  birincil: "bg-marka-700 text-white hover:bg-marka-800 focus-visible:outline-marka-700",
  ikincil: "bg-white text-slate-800 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-slate-500",
  tehlike: "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  hayalet: "text-slate-700 hover:bg-slate-100 focus-visible:outline-slate-500",
  basari: "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-emerald-600",
};
const BOYUT: Record<Boyut, string> = {
  kucuk: "h-9 px-3 text-sm",
  normal: "h-11 px-4 text-base",
  buyuk: "h-14 px-6 text-lg",
};

export function dugmeSinifi(varyant: Varyant = "birincil", boyut: Boyut = "normal", ek = "") {
  return `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${VARYANT[varyant]} ${BOYUT[boyut]} ${ek}`;
}

