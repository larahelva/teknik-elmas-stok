import type { Metadata } from "next";
import Form from "next/form";
import type { Prisma } from "@/generated/prisma/client";
import { girdiSinifi } from "@/components/ui/Alan";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { Kart, SayfaBasligi } from "@/components/ui/Kart";
import { Rozet } from "@/components/ui/Rozet";
import { Sayfalama } from "@/components/ui/Sayfalama";
import { izinGerekli } from "@/lib/auth/oturum";
import { db } from "@/lib/db";
import { DENETIM_ISLEM_ADLARI, UYARI_ISLEMLERI, type DenetimIslemiAdi } from "@/lib/etiketlerDenetim";
import { tarihSaatBicimle } from "@/lib/format";

export const metadata: Metadata = { title: "Denetim kayıtları" };

const SAYFA = 50;

export default async function DenetimSayfasi({ searchParams }: PageProps<"/yonetim/denetim">) {
  await izinGerekli("denetim.goruntule");
  const sp = await searchParams;
  const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const islem = tek(sp.islem);
  const sayfa = Math.max(1, Number(tek(sp.sayfa)) || 1);

  const where: Prisma.DenetimKaydiWhereInput =
    islem === "uyarilar"
      ? { islem: { in: UYARI_ISLEMLERI } }
      : islem && islem in DENETIM_ISLEM_ADLARI
        ? { islem: islem as DenetimIslemiAdi }
        : {};

  const [kayitlar, toplam] = await Promise.all([
    db.denetimKaydi.findMany({
      where,
      orderBy: { tarih: "desc" },
      skip: (sayfa - 1) * SAYFA,
      take: SAYFA,
      include: { kullanici: { select: { adSoyad: true } } },
    }),
    db.denetimKaydi.count({ where }),
  ]);

  return (
    <>
      <SayfaBasligi
        baslik="Denetim kayıtları"
        aciklama="Girişler, yetkisiz erişim denemeleri ve yönetim işlemleri. Kayıtlar uygulamadan silinemez veya değiştirilemez."
      />
      <Kart>
        <Form action="/yonetim/denetim" className="mb-4 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="islem">
            İşlem türü
          </label>
          <select id="islem" name="islem" defaultValue={islem ?? ""} className={`${girdiSinifi} max-w-xs`}>
            <option value="">Tüm işlemler</option>
            <option value="uyarilar">⚠ Sadece güvenlik uyarıları</option>
            {Object.entries(DENETIM_ISLEM_ADLARI).map(([k, ad]) => (
              <option key={k} value={k}>
                {ad}
              </option>
            ))}
          </select>
          <button type="submit" className={dugmeSinifi("ikincil")}>
            Filtrele
          </button>
        </Form>

        {kayitlar.length === 0 ? (
          <p className="py-8 text-center text-slate-500">Kayıt yok.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {kayitlar.map((k) => {
              const uyari = UYARI_ISLEMLERI.includes(k.islem);
              return (
                <li key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <span className="w-36 shrink-0 text-sm text-slate-500 tabular-nums">{tarihSaatBicimle(k.tarih)}</span>
                  <Rozet renk={uyari ? "kirmizi" : k.islem.startsWith("GIRIS") || k.islem === "CIKIS" ? "gri" : "marka"}>
                    {DENETIM_ISLEM_ADLARI[k.islem]}
                  </Rozet>
                  <span className="font-medium">{k.kullanici?.adSoyad ?? k.kullaniciAdi ?? "—"}</span>
                  {k.hedef && <span className="min-w-0 flex-1 truncate text-slate-600">{k.hedef}</span>}
                  <span className="ml-auto font-mono text-xs text-slate-400">{k.ip}</span>
                </li>
              );
            })}
          </ul>
        )}
        <Sayfalama sayfa={sayfa} sayfaSayisi={Math.max(1, Math.ceil(toplam / SAYFA))} yol="/yonetim/denetim" parametreler={{ islem }} />
      </Kart>
    </>
  );
}
