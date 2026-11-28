import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { yoneticiIcinZorunlu } from "./ikiAdim";
import { bostaKalmaMs, oturumDurumu, SON_ERISIM_GUNCELLEME_MS } from "./oturumKurallari";
import { etkinIzinler, izinVarMi, type Izin, type Rol } from "./yetkiler";

export const OTURUM_CEREZI = "te_oturum";

function sureMs() {
  const gun = Number(process.env.OTURUM_SURESI_GUN ?? 7);
  return (Number.isFinite(gun) && gun > 0 ? gun : 7) * 24 * 60 * 60 * 1000;
}

function tokenOzeti(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type OturumKullanicisi = {
  id: string;
  kullaniciAdi: string;
  adSoyad: string;
  rol: Rol;
  /** Geçerli izinler (rol varsayılanı veya kişiye özel set) – her istekte veritabanından okunur */
  izinler: Izin[];
  ikiAdimAktif: boolean;
};

/** İki adımlı doğrulama kodunun girilmesi için verilen süre */
const BEKLEYEN_OTURUM_MS = 10 * 60 * 1000;

/**
 * Yeni oturum açar. `ikiAdimBekliyor` ise oturum yalnızca doğrulama kodu girilene kadar
 * (10 dk) geçerlidir ve hiçbir sayfaya erişim vermez.
 */
export async function oturumOlustur(kullaniciId: string, secenek: { ikiAdimBekliyor?: boolean } = {}) {
  const token = randomBytes(32).toString("base64url");
  const bitis = new Date(Date.now() + (secenek.ikiAdimBekliyor ? BEKLEYEN_OTURUM_MS : sureMs()));
  await db.oturum.create({ data: { id: tokenOzeti(token), kullaniciId, bitis, ikiAdimBekliyor: !!secenek.ikiAdimBekliyor } });
  (await cookies()).set(OTURUM_CEREZI, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: bitis,
  });
}

export async function oturumuKapat() {
  const jar = await cookies();
  const token = jar.get(OTURUM_CEREZI)?.value;
  if (token) await db.oturum.deleteMany({ where: { id: tokenOzeti(token) } });
  jar.delete(OTURUM_CEREZI);
}

/**
 * Geçerli oturumun kullanıcısı; yoksa null. Pasif kullanıcıların oturumu geçersizdir.
 * Süresi dolan veya belirli süre (OTURUM_BOSTA_DAKIKA) işlem yapılmayan oturum silinir.
 */
export const mevcutKullanici = cache(async (): Promise<OturumKullanicisi | null> => {
  const token = (await cookies()).get(OTURUM_CEREZI)?.value;
  if (!token) return null;
  const id = tokenOzeti(token);
  const oturum = await db.oturum.findUnique({
    where: { id },
    include: {
      kullanici: {
        select: { id: true, kullaniciAdi: true, adSoyad: true, rol: true, aktif: true, ozelIzinlerAktif: true, ozelIzinler: true, ikiAdimAktif: true },
      },
    },
  });
  // Kod bekleyen oturum giriş sayılmaz
  if (!oturum || !oturum.kullanici.aktif || oturum.ikiAdimBekliyor) return null;

  const simdi = new Date();
  const durum = oturumDurumu(oturum, simdi, bostaKalmaMs());
  if (durum !== "gecerli") {
    await db.oturum.deleteMany({ where: { id } });
    if (durum === "bosta_kaldi") {
      await db.denetimKaydi
        .create({ data: { islem: "OTURUM_ZAMAN_ASIMI", kullaniciId: oturum.kullanici.id, kullaniciAdi: oturum.kullanici.kullaniciAdi } })
        .catch(() => {});
    }
    return null;
  }
  if (simdi.getTime() - oturum.sonErisim.getTime() > SON_ERISIM_GUNCELLEME_MS) {
    await db.oturum.updateMany({ where: { id }, data: { sonErisim: simdi } });
  }

  const { kullaniciAdi, adSoyad, rol, ozelIzinlerAktif, ozelIzinler, ikiAdimAktif } = oturum.kullanici;
  return {
    id: oturum.kullanici.id,
    kullaniciAdi,
    adSoyad,
    rol,
    izinler: etkinIzinler(rol, { aktif: ozelIzinlerAktif, izinler: ozelIzinler }),
    ikiAdimAktif,
  };
});

/** Şifresi doğrulanmış, doğrulama kodu bekleyen oturum (yalnızca /giris/dogrulama kullanır) */
export async function bekleyenOturum() {
  const token = (await cookies()).get(OTURUM_CEREZI)?.value;
  if (!token) return null;
  const oturum = await db.oturum.findUnique({ where: { id: tokenOzeti(token) }, include: { kullanici: true } });
  if (!oturum || !oturum.ikiAdimBekliyor || !oturum.kullanici.aktif || !oturum.kullanici.ikiAdimAktif) return null;
  if (oturum.bitis <= new Date()) {
    await db.oturum.deleteMany({ where: { id: oturum.id } });
    return null;
  }
  return oturum;
}

/**
 * Sayfalarda kullanılır: oturum yoksa giriş sayfasına yönlendirir.
 * İki adımlı doğrulama zorunluysa ve yönetici henüz kurmadıysa kurulum sayfasına gönderir.
 */
export async function oturumGerekli(): Promise<OturumKullanicisi> {
  const k = await mevcutKullanici();
  if (!k) redirect("/giris");
  if (k.rol === "YONETICI" && !k.ikiAdimAktif && yoneticiIcinZorunlu()) redirect("/iki-adim");
  return k;
}

/** Sayfa ve Server Action'larda kullanılır: izin yoksa 403. */
export async function izinGerekli(izin: Izin): Promise<OturumKullanicisi> {
  const k = await oturumGerekli();
  if (!izinVarMi(k, izin)) {
    // Döngüsel bağımlılık olmasın diye doğrudan yazılır
    await db.denetimKaydi
      .create({ data: { islem: "YETKISIZ_ERISIM", kullaniciId: k.id, kullaniciAdi: k.kullaniciAdi, hedef: `İzin: ${izin}` } })
      .catch(() => {});
    forbidden();
  }
  return k;
}

export async function kullanicininOturumlariniSil(kullaniciId: string) {
  await db.oturum.deleteMany({ where: { kullaniciId } });
}

/** Kullanıcının bu cihaz dışındaki bütün oturumlarını kapatır (güvenlik ayarı değişince) */
export async function digerOturumlariSil(kullaniciId: string) {
  const token = (await cookies()).get(OTURUM_CEREZI)?.value;
  await db.oturum.deleteMany({ where: { kullaniciId, ...(token ? { id: { not: tokenOzeti(token) } } : {}) } });
}
