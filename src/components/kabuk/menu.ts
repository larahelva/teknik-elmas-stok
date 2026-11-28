import type { Izin } from "@/lib/auth/yetkiler";

export type MenuOgesi = { href: string; ad: string; ikon: IkonAdi; izin?: Izin };
export type IkonAdi = "ev" | "stok" | "urun" | "gecmis" | "takvim" | "uretim" | "kullanici" | "ayar" | "hesap";

// Her aşamada yeni sayfalar buraya eklenecek.
export const MENU: MenuOgesi[] = [
  { href: "/", ad: "Ana Sayfa", ikon: "ev" },
  { href: "/stok", ad: "Stok Giriş / Çıkış", ikon: "stok", izin: "stok.hareket" },
  { href: "/teslimatlar", ad: "Teslimat takvimi", ikon: "takvim", izin: "teslimat.goruntule" },
  { href: "/uretim-ihtiyaci", ad: "Üretim ihtiyacı", ikon: "uretim", izin: "uretim.goruntule" },
  { href: "/urunler", ad: "Ürünler", ikon: "urun", izin: "urun.goruntule" },
  { href: "/hareketler", ad: "Hareket geçmişi", ikon: "gecmis", izin: "hareket.goruntule" },
  { href: "/yonetim/tanimlar", ad: "Kategori ve birimler", ikon: "ayar", izin: "tanim.yonet" },
  { href: "/yonetim/kullanicilar", ad: "Kullanıcılar", ikon: "kullanici", izin: "kullanici.yonet" },
  { href: "/yonetim/excel", ad: "Excel bağlantısı", ikon: "ayar", izin: "excel.yonet" },
  { href: "/yonetim/denetim", ad: "Denetim kayıtları", ikon: "gecmis", izin: "denetim.goruntule" },
  { href: "/hesabim", ad: "Hesabım", ikon: "hesap" },
];
