import "server-only";
import { db } from "@/lib/db";

export async function urunFormSecenekleri() {
  const [kategoriler, birimler] = await Promise.all([
    db.kategori.findMany({ orderBy: { ad: "asc" }, select: { id: true, ad: true } }),
    db.birim.findMany({ orderBy: { ad: "asc" }, select: { id: true, ad: true, kisaltma: true, ondalikIzinli: true } }),
  ]);
  // "Adet" varsayılan olarak ilk sırada
  birimler.sort((a, b) => (a.ad === "Adet" ? -1 : b.ad === "Adet" ? 1 : 0));
  return { kategoriler, birimler };
}
