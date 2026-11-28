import "server-only";
import { headers } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { DenetimIslemiAdi } from "@/lib/etiketlerDenetim";

export async function istemciIp(): Promise<string> {
  const h = await headers();
  // Netlify gerçek istemci IP'sini bu başlıkta verir (X-Forwarded-For istemci tarafından
  // uydurulabilir; hatalı giriş sınırı IP'ye bağlı olduğu için önce güvenilir başlık)
  const netlify = h.get("x-nf-client-connection-ip");
  if (netlify) return netlify.trim();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "yerel";
}

type Kayit = {
  islem: DenetimIslemiAdi;
  kullanici?: { id: string; kullaniciAdi: string } | null;
  /** Kullanıcı bulunamadığında (örn. hatalı giriş) yazılan ad */
  kullaniciAdi?: string;
  hedef?: string;
  ayrinti?: Prisma.InputJsonValue;
};

/**
 * Denetim kaydı yazar. Kayıt yazılamazsa asıl işlemi bozmaz, sunucu günlüğüne hata düşer.
 */
export async function denetimKaydet(k: Kayit): Promise<void> {
  try {
    await db.denetimKaydi.create({
      data: {
        islem: k.islem,
        kullaniciId: k.kullanici?.id ?? null,
        kullaniciAdi: k.kullanici?.kullaniciAdi ?? k.kullaniciAdi?.slice(0, 64) ?? null,
        hedef: k.hedef?.slice(0, 300) ?? null,
        ayrinti: k.ayrinti,
        ip: await istemciIp(),
      },
    });
  } catch (e) {
    console.error("[denetim] kayıt yazılamadı:", k.islem, e);
  }
}
