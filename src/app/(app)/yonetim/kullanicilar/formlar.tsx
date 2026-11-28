"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { Alan, SecimAlani } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { Dugme, GonderDugmesi } from "@/components/ui/Dugme";
import { etkinIzinler, IZIN_GRUPLARI, ROL_ADLARI, type Rol } from "@/lib/auth/yetkiler";
import { useFormDogrulama } from "@/lib/useFormDogrulama";
import { kullaniciEkleSemasi, kullaniciGuncelleSemasi, sifreSifirlaSemasi } from "@/lib/validasyon/kullanici";
import { aktiflikDegistir, ikiAdimSifirla, kullaniciEkle, kullaniciGuncelle, sifreSifirla, yetkileriKaydet } from "./actions";

function RolSecenekleri() {
  return (
    <>
      {(Object.keys(ROL_ADLARI) as Rol[]).map((r) => (
        <option key={r} value={r}>
          {ROL_ADLARI[r]}
        </option>
      ))}
    </>
  );
}

export function YeniKullaniciFormu() {
  const [sunucu, eylem] = useActionState(kullaniciEkle, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(kullaniciEkleSemasi, sunucu);
  const d = sunucu?.degerler;

  return (
    <form action={eylem} onSubmit={onSubmit} noValidate className="space-y-4">
      <Bildirim durum={durum} />
      <Alan etiket="Ad soyad" ad="adSoyad" required defaultValue={d?.adSoyad} hatalar={hatalar.adSoyad} />
      <Alan
        etiket="Kullanıcı adı"
        ad="kullaniciAdi"
        required
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={d?.kullaniciAdi}
        hatalar={hatalar.kullaniciAdi}
        ipucu="Örn. ayse.kaya – girişte kullanılır."
      />
      <SecimAlani etiket="Rol" ad="rol" defaultValue={d?.rol ?? "CALISAN"} hatalar={hatalar.rol}>
        <RolSecenekleri />
      </SecimAlani>
      <Alan etiket="Şifre" ad="sifre" type="password" autoComplete="new-password" required hatalar={hatalar.sifre} ipucu="En az 8 karakter." />
      <GonderDugmesi className="w-full">Kullanıcı ekle</GonderDugmesi>
    </form>
  );
}

type SatirKullanici = {
  id: string;
  kullaniciAdi: string;
  adSoyad: string;
  rol: Rol;
  aktif: boolean;
  olusturulma: string;
  ozelIzinlerAktif: boolean;
  ozelIzinler: string[];
  ikiAdimAktif: boolean;
};

export function KullaniciSatiri({ kullanici: k, benMiyim }: { kullanici: SatirKullanici; benMiyim: boolean }) {
  const [panel, setPanel] = useState<"duzenle" | "sifre" | "yetki" | null>(null);
  const [aktiflikDurumu, aktiflikEylemi] = useActionState(aktiflikDegistir, undefined);
  const [ikiAdimDurumu, ikiAdimEylemi] = useActionState(ikiAdimSifirla, undefined);

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className={`font-semibold ${k.aktif ? "text-slate-900" : "text-slate-400 line-through"}`}>
            {k.adSoyad} {benMiyim && <span className="font-normal text-slate-500">(siz)</span>}
          </p>
          <p className="text-sm text-slate-500">
            @{k.kullaniciAdi} · {k.olusturulma} tarihinde eklendi
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${k.rol === "YONETICI" ? "bg-marka-100 text-marka-800" : "bg-slate-100 text-slate-700"}`}>
            {ROL_ADLARI[k.rol]}
          </span>
          {k.rol === "CALISAN" && k.ozelIzinlerAktif && (
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">Özel yetki</span>
          )}
          {k.ikiAdimAktif && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">2 adımlı doğrulama</span>}
          {!k.aktif && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Pasif</span>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Dugme varyant="ikincil" boyut="kucuk" onClick={() => setPanel(panel === "duzenle" ? null : "duzenle")} aria-expanded={panel === "duzenle"}>
          Düzenle
        </Dugme>
        <Dugme varyant="ikincil" boyut="kucuk" onClick={() => setPanel(panel === "sifre" ? null : "sifre")} aria-expanded={panel === "sifre"}>
          Şifre sıfırla
        </Dugme>
        {k.rol === "CALISAN" && (
          <Dugme varyant="ikincil" boyut="kucuk" onClick={() => setPanel(panel === "yetki" ? null : "yetki")} aria-expanded={panel === "yetki"}>
            Yetkiler
          </Dugme>
        )}
        {!benMiyim && k.ikiAdimAktif && (
          <form
            action={ikiAdimEylemi}
            onSubmit={(e) => {
              if (!confirm(`${k.adSoyad} için iki adımlı doğrulama sıfırlansın mı? Yalnızca telefonunu kaybettiyse yapın; açık oturumları kapatılacak.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={k.id} />
            <GonderDugmesi varyant="ikincil" boyut="kucuk" bekleme="…">
              Doğrulamayı sıfırla
            </GonderDugmesi>
          </form>
        )}
        {!benMiyim && (
          <form
            action={aktiflikEylemi}
            onSubmit={(e) => {
              if (k.aktif && !confirm(`${k.adSoyad} pasife alınsın mı? Açık oturumları kapatılacak.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={k.id} />
            <input type="hidden" name="aktif" value={k.aktif ? "0" : "1"} />
            <GonderDugmesi varyant={k.aktif ? "hayalet" : "ikincil"} boyut="kucuk" bekleme="…" className={k.aktif ? "text-red-700 hover:bg-red-50" : ""}>
              {k.aktif ? "Pasife al" : "Aktif et"}
            </GonderDugmesi>
          </form>
        )}
      </div>
      {aktiflikDurumu?.hata && (
        <div className="mt-3">
          <Bildirim durum={aktiflikDurumu} />
        </div>
      )}
      {ikiAdimDurumu && (
        <div className="mt-3">
          <Bildirim durum={ikiAdimDurumu} />
        </div>
      )}

      {panel === "duzenle" && <DuzenleFormu k={k} benMiyim={benMiyim} />}
      {panel === "sifre" && <SifreFormu k={k} kapat={() => setPanel(null)} />}
      {panel === "yetki" && <YetkiFormu k={k} />}
    </li>
  );
}

function DuzenleFormu({ k, benMiyim }: { k: SatirKullanici; benMiyim: boolean }) {
  const [sunucu, eylem] = useActionState(kullaniciGuncelle, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(kullaniciGuncelleSemasi, sunucu);
  return (
    <form action={eylem} onSubmit={onSubmit} noValidate className="mt-3 space-y-3 rounded-lg bg-slate-50 p-4">
      <Bildirim durum={durum} />
      <input type="hidden" name="id" value={k.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Alan etiket="Ad soyad" ad="adSoyad" id={`adSoyad-${k.id}`} defaultValue={k.adSoyad} required hatalar={hatalar.adSoyad} />
        <SecimAlani etiket="Rol" ad="rol" id={`rol-${k.id}`} defaultValue={k.rol} disabled={benMiyim} hatalar={hatalar.rol}>
          <RolSecenekleri />
        </SecimAlani>
        {/* devre dışı select gönderilmez; kendi rolü değişmesin diye gizli alan */}
        {benMiyim && <input type="hidden" name="rol" value={k.rol} />}
      </div>
      <GonderDugmesi boyut="kucuk">Kaydet</GonderDugmesi>
    </form>
  );
}

function SifreFormu({ k, kapat }: { k: SatirKullanici; kapat: () => void }) {
  const [sunucu, eylem] = useActionState(sifreSifirla, undefined);
  const { onSubmit, durum, hatalar } = useFormDogrulama(sifreSifirlaSemasi, sunucu);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (sunucu?.basarili) ref.current?.reset();
  }, [sunucu]);
  return (
    <form ref={ref} action={eylem} onSubmit={onSubmit} noValidate className="mt-3 space-y-3 rounded-lg bg-slate-50 p-4">
      <Bildirim durum={durum} />
      <input type="hidden" name="id" value={k.id} />
      <Alan
        etiket={`${k.adSoyad} için yeni şifre`}
        ad="sifre"
        id={`sifre-${k.id}`}
        type="password"
        autoComplete="new-password"
        required
        hatalar={hatalar.sifre}
        ipucu="En az 8 karakter. Şifreyi kullanıcıya siz iletin."
      />
      <div className="flex gap-2">
        <GonderDugmesi boyut="kucuk">Şifreyi değiştir</GonderDugmesi>
        <Dugme varyant="hayalet" boyut="kucuk" onClick={kapat}>
          Kapat
        </Dugme>
      </div>
    </form>
  );
}

function YetkiFormu({ k }: { k: SatirKullanici }) {
  const [sunucu, eylem] = useActionState(yetkileriKaydet, undefined);
  const [ozel, setOzel] = useState(k.ozelIzinlerAktif);
  // Özel moda geçerken başlangıç seçimi: mevcut özel set ya da rol varsayılanları
  const baslangic = new Set<string>(k.ozelIzinlerAktif ? k.ozelIzinler : etkinIzinler("CALISAN"));
  const varsayilan = new Set<string>(etkinIzinler("CALISAN"));
  return (
    <form action={eylem} className="mt-3 space-y-4 rounded-lg bg-slate-50 p-4">
      <Bildirim durum={sunucu} />
      <input type="hidden" name="id" value={k.id} />
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold text-slate-900">{k.adSoyad} neleri yapabilir?</legend>
        <label className="flex items-start gap-2">
          <input type="radio" name="mod" value="varsayilan" checked={!ozel} onChange={() => setOzel(false)} className="mt-1 size-4 accent-marka-700" />
          <span>
            <span className="font-medium">Çalışan rolünün varsayılanları</span>
            <span className="block text-sm text-slate-500">Stok giriş/çıkış, ürünleri görme/ekleme/düzenleme, teslimatları görme ve durum değiştirme.</span>
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="radio" name="mod" value="ozel" checked={ozel} onChange={() => setOzel(true)} className="mt-1 size-4 accent-marka-700" />
          <span className="font-medium">Kişiye özel</span>
        </label>
      </fieldset>

      <div className={`grid gap-4 2xl:grid-cols-2 ${ozel ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!ozel}>
        {IZIN_GRUPLARI.map((g) => (
          <fieldset key={g.baslik} className="space-y-1.5">
            <legend className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{g.baslik}</legend>
            {g.izinler.map((i) => (
              <label key={i.izin} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  name="izin"
                  value={i.izin}
                  defaultChecked={baslangic.has(i.izin)}
                  disabled={!ozel}
                  className="mt-0.5 size-4 rounded accent-marka-700"
                />
                <span>
                  {i.ad}
                  {varsayilan.has(i.izin) && <span className="ml-1 text-xs text-slate-400">(varsayılan)</span>}
                  {i.aciklama && <span className="block text-xs text-slate-500">{i.aciklama}</span>}
                </span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <p className="text-xs text-slate-500">Kullanıcı yönetimi, denetim kayıtları ve Excel bağlantısı yalnızca yöneticilere açıktır.</p>
      <GonderDugmesi boyut="kucuk">Yetkileri kaydet</GonderDugmesi>
    </form>
  );
}
