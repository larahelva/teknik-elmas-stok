"use server";
import { revalidatePath } from "next/cache";
import { izinGerekli, kullanicininOturumlariniSil, type OturumKullanicisi } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { formVerisi, zodHatasi, type FormDurumu } from "@/lib/formDurumu";
import { kullaniciEkleSemasi, kullaniciGuncelleSemasi, sifreSifirlaSemasi } from "@/lib/validasyon/kullanici";
import { denetimKaydet } from "@/server/denetim";
import type { DenetimIslemiAdi } from "@/lib/etiketlerDenetim";
import * as servis from "@/server/kullaniciServisi";
import { ikiAdimKapat } from "@/server/ikiAdimServisi";

const YOL = "/yonetim/kullanicilar";

async function hedefAdi(id: string) {
  const k = await db.kullanici.findUnique({ where: { id }, select: { kullaniciAdi: true } });
  return `Kullanıcı: ${k?.kullaniciAdi ?? id}`;
}

/** İşi çalıştırır; başarılıysa denetim kaydı yazar. */
async function guvenli(
  yapan: OturumKullanicisi,
  islem: DenetimIslemiAdi,
  is: () => Promise<{ mesaj: string; hedef: string; ayrinti?: Record<string, string | boolean> }>,
): Promise<FormDurumu> {
  try {
    const { mesaj, hedef, ayrinti } = await is();
    await denetimKaydet({ islem, kullanici: yapan, hedef, ayrinti });
    revalidatePath(YOL);
    return { basarili: mesaj, zaman: Date.now() };
  } catch (e) {
    if (e instanceof servis.IsKuraliHatasi) return { hata: e.message, zaman: Date.now() };
    throw e;
  }
}

export async function kullaniciEkle(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("kullanici.yonet");
  const veri = formVerisi(fd);
  const s = kullaniciEkleSemasi.safeParse(veri);
  if (!s.success) return { ...zodHatasi(s.error), degerler: { ...veri, sifre: "" } };
  const sonuc = await guvenli(yapan, "KULLANICI_EKLEME", async () => {
    await servis.kullaniciEkle(s.data);
    return { mesaj: `${s.data.adSoyad} eklendi.`, hedef: `Kullanıcı: ${s.data.kullaniciAdi}`, ayrinti: { rol: s.data.rol } };
  });
  return sonuc.hata ? { ...sonuc, degerler: { ...veri, sifre: "" } } : sonuc;
}

export async function kullaniciGuncelle(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("kullanici.yonet");
  const s = kullaniciGuncelleSemasi.safeParse(formVerisi(fd));
  if (!s.success) return zodHatasi(s.error);
  return guvenli(yapan, "KULLANICI_GUNCELLEME", async () => {
    await servis.kullaniciGuncelle(yapan.id, s.data);
    return { mesaj: "Kaydedildi.", hedef: await hedefAdi(s.data.id), ayrinti: { adSoyad: s.data.adSoyad, rol: s.data.rol } };
  });
}

export async function aktiflikDegistir(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("kullanici.yonet");
  const id = String(fd.get("id") ?? "");
  const aktif = fd.get("aktif") === "1";
  return guvenli(yapan, "KULLANICI_AKTIFLIK", async () => {
    await servis.aktiflikDegistir(yapan.id, id, aktif);
    return { mesaj: aktif ? "Kullanıcı aktif edildi." : "Kullanıcı pasife alındı.", hedef: await hedefAdi(id), ayrinti: { aktif } };
  });
}

export async function sifreSifirla(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("kullanici.yonet");
  const s = sifreSifirlaSemasi.safeParse(formVerisi(fd));
  if (!s.success) return zodHatasi(s.error);
  return guvenli(yapan, "SIFRE_SIFIRLAMA", async () => {
    await servis.sifreSifirla(s.data.id, s.data.sifre);
    return { mesaj: "Şifre değiştirildi. Kullanıcının açık oturumları kapatıldı.", hedef: await hedefAdi(s.data.id) };
  });
}

export async function yetkileriKaydet(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("kullanici.yonet");
  const id = String(fd.get("id") ?? "");
  const ozel = fd.get("mod") === "ozel" ? fd.getAll("izin").map(String) : null;
  return guvenli(yapan, "KULLANICI_YETKI", async () => {
    const r = await servis.yetkileriKaydet(id, ozel);
    return {
      mesaj: ozel ? "Kişiye özel yetkiler kaydedildi. Hemen geçerli olur." : "Rol varsayılan yetkilerine dönüldü.",
      hedef: `Kullanıcı: ${r.kullaniciAdi}`,
      ayrinti: { mod: ozel ? "ozel" : "varsayilan", izinler: r.izinler.join(", ") },
    };
  });
}

/** Telefonunu kaybeden kullanıcı için: doğrulamayı kapatır, oturumlarını sonlandırır */
export async function ikiAdimSifirla(_o: FormDurumu | undefined, fd: FormData): Promise<FormDurumu> {
  const yapan = await izinGerekli("kullanici.yonet");
  const id = String(fd.get("id") ?? "");
  return guvenli(yapan, "IKI_ADIM_SIFIRLAMA", async () => {
    if (id === yapan.id) throw new servis.IsKuraliHatasi("Kendi doğrulamanızı Hesabım sayfasından yönetin.");
    await ikiAdimKapat(id);
    await kullanicininOturumlariniSil(id);
    return { mesaj: "İki adımlı doğrulama sıfırlandı. Kullanıcı bir sonraki girişte yeniden kurabilir.", hedef: await hedefAdi(id) };
  });
}
