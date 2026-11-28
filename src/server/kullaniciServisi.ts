import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { sifreHashle } from "@/lib/auth/sifre";
import type { Rol } from "@/lib/auth/yetkiler";
import { IsKuraliHatasi } from "./hatalar";

export { IsKuraliHatasi };

/** Sistemde en az bir aktif yönetici kalmalı. */
async function sonYoneticiKontrolu(tx: Prisma.TransactionClient, kullaniciId: string) {
  const hedef = await tx.kullanici.findUnique({ where: { id: kullaniciId } });
  if (!hedef) throw new IsKuraliHatasi("Kullanıcı bulunamadı.");
  if (hedef.rol !== "YONETICI" || !hedef.aktif) return;
  const digerYoneticiler = await tx.kullanici.count({
    where: { rol: "YONETICI", aktif: true, id: { not: kullaniciId } },
  });
  if (digerYoneticiler === 0) throw new IsKuraliHatasi("Sistemde en az bir aktif yönetici kalmalı.");
}

export async function kullaniciEkle(v: { kullaniciAdi: string; adSoyad: string; rol: Rol; sifre: string }) {
  try {
    return await db.kullanici.create({
      data: { kullaniciAdi: v.kullaniciAdi, adSoyad: v.adSoyad, rol: v.rol, sifreHash: await sifreHashle(v.sifre) },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new IsKuraliHatasi("Bu kullanıcı adı zaten kullanılıyor.");
    }
    throw e;
  }
}

export async function kullaniciGuncelle(yapanId: string, v: { id: string; adSoyad: string; rol: Rol }) {
  await db.$transaction(async (tx) => {
    if (v.rol !== "YONETICI") {
      if (v.id === yapanId) throw new IsKuraliHatasi("Kendi yönetici yetkinizi kaldıramazsınız.");
      await sonYoneticiKontrolu(tx, v.id);
    }
    await tx.kullanici.update({ where: { id: v.id }, data: { adSoyad: v.adSoyad, rol: v.rol } });
  });
}

export async function aktiflikDegistir(yapanId: string, id: string, aktif: boolean) {
  await db.$transaction(async (tx) => {
    if (!aktif) {
      if (id === yapanId) throw new IsKuraliHatasi("Kendi hesabınızı pasife alamazsınız.");
      await sonYoneticiKontrolu(tx, id);
    }
    await tx.kullanici.update({ where: { id }, data: { aktif } });
    // Pasife alınan kullanıcının açık oturumları hemen kapanır
    if (!aktif) await tx.oturum.deleteMany({ where: { kullaniciId: id } });
  });
}

export async function sifreSifirla(id: string, yeniSifre: string) {
  const sifreHash = await sifreHashle(yeniSifre);
  await db.$transaction([
    db.kullanici.update({ where: { id }, data: { sifreHash } }),
    db.oturum.deleteMany({ where: { kullaniciId: id } }),
  ]);
}

/** Çalışanın yetkileri: rol varsayılanı (ozel=null) ya da kişiye özel izin seti */
export async function yetkileriKaydet(id: string, ozel: string[] | null) {
  const { VERILEBILIR_IZINLER } = await import("@/lib/auth/yetkiler");
  const k = await db.kullanici.findUnique({ where: { id }, select: { rol: true, kullaniciAdi: true } });
  if (!k) throw new IsKuraliHatasi("Kullanıcı bulunamadı.");
  if (k.rol === "YONETICI") throw new IsKuraliHatasi("Yöneticiler her zaman bütün yetkilere sahiptir; kişiye özel yetki verilemez.");
  const temiz = ozel ? VERILEBILIR_IZINLER.filter((i) => ozel.includes(i)) : [];
  await db.kullanici.update({ where: { id }, data: { ozelIzinlerAktif: ozel !== null, ozelIzinler: temiz } });
  return { kullaniciAdi: k.kullaniciAdi, izinler: temiz };
}
