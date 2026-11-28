// Saf yetki tanımları – hem sunucu hem arayüz bu dosyayı kullanır.
// Arayüz yalnızca buton/menü göstermek için kullanır; asıl kontrol
// sunucuda `izinGerekli()` ile yapılır (src/lib/auth/oturum.ts).
//
// Kurallar:
// - Yönetici her zaman bütün izinlere sahiptir (kimse kendini/sistemi kilitleyemesin).
// - Çalışan, varsayılan olarak rolünün izinlerini alır. Yönetici, bir çalışana kişiye özel
//   izin seti tanımlayabilir; bu sette yalnızca VERILEBILIR_IZINLER yer alabilir.

export type Rol = "YONETICI" | "CALISAN";

/** İzin → varsayılan olarak hangi rollerde açık */
export const IZINLER = {
  "stok.hareket": ["YONETICI", "CALISAN"],
  "stok.sayimDuzeltme": ["YONETICI"],
  "urun.goruntule": ["YONETICI", "CALISAN"],
  "urun.ekle": ["YONETICI", "CALISAN"],
  "urun.duzenle": ["YONETICI", "CALISAN"],
  /** Pasife alma, silme */
  "urun.yonet": ["YONETICI"],
  "tanim.yonet": ["YONETICI"],
  // Genel raporlar ve Excel/CSV dışa aktarma varsayılan olarak yalnızca yöneticide
  "hareket.goruntule": ["YONETICI"],
  "hareket.disaAktar": ["YONETICI"],
  "teslimat.goruntule": ["YONETICI", "CALISAN"],
  "teslimat.yonet": ["YONETICI"],
  "teslimat.durumDegistir": ["YONETICI", "CALISAN"],
  "uretim.goruntule": ["YONETICI"],
  "kullanici.yonet": ["YONETICI"],
  /** Güvenlik/denetim kayıtları */
  "denetim.goruntule": ["YONETICI"],
  /** Canlı Excel bağlantısı anahtarlarını yönetme */
  "excel.yonet": ["YONETICI"],
} as const satisfies Record<string, readonly Rol[]>;

export type Izin = keyof typeof IZINLER;

export const TUM_IZINLER = Object.keys(IZINLER) as Izin[];

/** Yönetim ve güvenlik izinleri çalışanlara verilemez */
export const YALNIZ_YONETICI: readonly Izin[] = ["kullanici.yonet", "denetim.goruntule", "excel.yonet"];
export const VERILEBILIR_IZINLER: readonly Izin[] = TUM_IZINLER.filter((i) => !YALNIZ_YONETICI.includes(i));

/** Yetki ekranında gösterilen gruplar ve açıklamalar */
export const IZIN_GRUPLARI: { baslik: string; izinler: { izin: Izin; ad: string; aciklama?: string }[] }[] = [
  {
    baslik: "Stok",
    izinler: [
      { izin: "stok.hareket", ad: "Stok giriş / çıkış yapabilir" },
      { izin: "stok.sayimDuzeltme", ad: "Sayım düzeltmesi yapabilir", aciklama: "Stoğu sayılan miktara eşitler" },
    ],
  },
  {
    baslik: "Ürünler",
    izinler: [
      { izin: "urun.goruntule", ad: "Ürünleri görebilir" },
      { izin: "urun.ekle", ad: "Yeni ürün ekleyebilir" },
      { izin: "urun.duzenle", ad: "Ürün bilgilerini düzenleyebilir" },
      { izin: "urun.yonet", ad: "Ürünü pasife alabilir / silebilir" },
      { izin: "tanim.yonet", ad: "Kategori ve birimleri yönetebilir" },
    ],
  },
  {
    baslik: "Raporlar",
    izinler: [
      { izin: "hareket.goruntule", ad: "Hareket geçmişini görebilir", aciklama: "Herkesin yaptığı bütün stok hareketleri" },
      { izin: "hareket.disaAktar", ad: "Hareketleri Excel/CSV indirebilir" },
      { izin: "uretim.goruntule", ad: "Üretim ihtiyacını görebilir / indirebilir" },
    ],
  },
  {
    baslik: "Teslimatlar",
    izinler: [
      { izin: "teslimat.goruntule", ad: "Teslimat takvimini görebilir" },
      { izin: "teslimat.durumDegistir", ad: "Teslimat durumunu değiştirebilir", aciklama: "“Teslim edildi” (stok çıkışı) dahil" },
      { izin: "teslimat.yonet", ad: "Teslimat ekleyebilir / düzenleyebilir / silebilir" },
    ],
  },
];

export function rolVarsayilanIzinleri(rol: Rol): Izin[] {
  return TUM_IZINLER.filter((i) => (IZINLER[i] as readonly Rol[]).includes(rol));
}

/** Kullanıcının geçerli izinleri */
export function etkinIzinler(rol: Rol, ozel?: { aktif: boolean; izinler: readonly string[] } | null): Izin[] {
  if (rol === "YONETICI") return [...TUM_IZINLER];
  if (!ozel?.aktif) return rolVarsayilanIzinleri(rol);
  return VERILEBILIR_IZINLER.filter((i) => ozel.izinler.includes(i));
}

export type YetkiSahibi = { rol: Rol; izinler: readonly Izin[] };

export function izinVarMi(k: YetkiSahibi, izin: Izin): boolean {
  return k.izinler.includes(izin);
}

export const ROL_ADLARI: Record<Rol, string> = {
  YONETICI: "Yönetici",
  CALISAN: "Çalışan",
};
