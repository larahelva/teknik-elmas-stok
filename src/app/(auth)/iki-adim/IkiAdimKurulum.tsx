"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { girdiSinifi } from "@/components/ui/Alan";
import { Bildirim } from "@/components/ui/Bildirim";
import { Dugme } from "@/components/ui/Dugme";
import { dugmeSinifi } from "@/components/ui/dugmeSinifi";
import { ikiAdimiKapat, kurtarmaKodlariYenile, kurulumuBaslat, kurulumuTamamla } from "./actions";

type Kurulum = { qrSvg: string; sirGosterim: string };

export function IkiAdimKurulum({ aktif, kapatilabilir, kalanKurtarma }: { aktif: boolean; kapatilabilir: boolean; kalanKurtarma: number }) {
  const router = useRouter();
  const [kurulum, setKurulum] = useState<Kurulum>();
  const [kodlar, setKodlar] = useState<string[]>();
  const [islem, setIslem] = useState<"yenile" | "kapat">();
  const [kod, setKod] = useState("");
  const [hata, setHata] = useState<string>();
  const [bekliyor, baslat] = useTransition();

  function calistir<T>(f: () => Promise<{ hata: string } | ({ hata?: undefined } & T)>, basarili: (r: T) => void) {
    setHata(undefined);
    baslat(async () => {
      const r = await f();
      if (r.hata !== undefined) {
        setHata(r.hata);
        setKod("");
      } else basarili(r as T);
    });
  }

  // Kurtarma kodları yalnızca bir kez gösterilir
  if (kodlar) {
    return (
      <div className="space-y-4">
        <Bildirim durum={{ basarili: aktif ? "Yeni kurtarma kodları oluşturuldu; eskiler artık geçersiz." : "İki adımlı doğrulama açıldı." }} />
        <div>
          <h2 className="font-semibold text-slate-900">Kurtarma kodlarınız</h2>
          <p className="mt-1 text-sm text-slate-600">
            Telefonunuzu kaybederseniz bu kodlarla giriş yapabilirsiniz. Her biri <strong>bir kez</strong> kullanılır.
            Bunları güvenli bir yere yazın ya da yazdırın; <strong>bir daha gösterilmeyecek.</strong>
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-4 font-mono text-base ring-1 ring-slate-200">
          {kodlar.map((k) => (
            <li key={k} className="text-center tracking-wider">
              {k}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <Dugme varyant="ikincil" onClick={() => navigator.clipboard?.writeText(kodlar.join("\n"))}>
            Kopyala
          </Dugme>
          <Dugme varyant="ikincil" onClick={() => window.print()}>
            Yazdır
          </Dugme>
          <Link href="/" className={dugmeSinifi("birincil")}>
            Kodları kaydettim, devam et
          </Link>
        </div>
      </div>
    );
  }

  const kodGirisi = (onay: string, gonder: () => void, varyant: "birincil" | "tehlike" = "birincil") => (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        gonder();
      }}
    >
      <label htmlFor="iki-adim-kod" className="block text-sm font-medium text-slate-700">
        Uygulamadaki 6 haneli kod
      </label>
      <input
        id="iki-adim-kod"
        value={kod}
        onChange={(e) => setKod(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        placeholder="123456"
        className={`${girdiSinifi} max-w-48 text-center font-mono text-xl tracking-[0.3em]`}
      />
      <button type="submit" disabled={bekliyor || kod.length !== 6} className={dugmeSinifi(varyant)}>
        {bekliyor ? "Kontrol ediliyor…" : onay}
      </button>
    </form>
  );

  if (aktif) {
    return (
      <div className="space-y-5">
        <Bildirim durum={{ basarili: "İki adımlı doğrulama açık." }} />
        <p className="text-sm text-slate-600">
          Kalan kurtarma kodu: <strong>{kalanKurtarma}</strong>
          {kalanKurtarma <= 3 && " – azaldı, yenilerini oluşturmanız önerilir."}
        </p>
        <Bildirim durum={hata ? { hata } : undefined} />
        {!islem && (
          <div className="flex flex-wrap gap-3">
            <Dugme varyant="ikincil" onClick={() => setIslem("yenile")}>
              Yeni kurtarma kodları oluştur
            </Dugme>
            {kapatilabilir && (
              <Dugme varyant="tehlike" onClick={() => setIslem("kapat")}>
                İki adımlı doğrulamayı kapat
              </Dugme>
            )}
          </div>
        )}
        {islem === "yenile" &&
          kodGirisi("Yeni kodları oluştur", () => calistir(() => kurtarmaKodlariYenile(kod), (r) => setKodlar(r.kodlar)))}
        {islem === "kapat" &&
          kodGirisi(
            "Kapat",
            () =>
              calistir(
                () => ikiAdimiKapat(kod),
                () => {
                  setIslem(undefined);
                  setKod("");
                  router.refresh();
                },
              ),
            "tehlike",
          )}
      </div>
    );
  }

  if (!kurulum) {
    return (
      <div className="space-y-4">
        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
          <li>
            Telefonunuza bir doğrulama uygulaması yükleyin: <strong>Google Authenticator</strong> veya{" "}
            <strong>Microsoft Authenticator</strong> (ücretsiz, App Store / Google Play).
          </li>
          <li>Aşağıdaki düğmeye basın, ekrana gelen QR kodunu uygulamayla okutun.</li>
          <li>Uygulamada görünen 6 haneli kodu girerek kurulumu bitirin.</li>
        </ol>
        <Bildirim durum={hata ? { hata } : undefined} />
        <Dugme disabled={bekliyor} onClick={() => calistir(() => kurulumuBaslat(), (r) => setKurulum(r))}>
          {bekliyor ? "Hazırlanıyor…" : "Kuruluma başla"}
        </Dugme>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        {/* SVG sunucuda, yalnızca bu kullanıcının otpauth adresinden üretilir */}
        <div className="size-48 shrink-0 rounded-xl bg-white p-2 ring-1 ring-slate-200" dangerouslySetInnerHTML={{ __html: kurulum.qrSvg }} />
        <div className="space-y-2 text-sm text-slate-600">
          <p>Doğrulama uygulamasında <strong>+</strong> → <strong>QR kodu tara</strong> deyip bu kodu okutun.</p>
          <p>
            Telefonda bu sayfayı açtıysanız QR okutamazsınız; uygulamada <strong>kurulum anahtarı gir</strong> seçeneğine şu anahtarı
            yazın:
          </p>
          <p className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-sm break-all text-slate-900 ring-1 ring-slate-200 select-all">
            {kurulum.sirGosterim}
          </p>
        </div>
      </div>
      <Bildirim durum={hata ? { hata } : undefined} />
      {kodGirisi("Doğrula ve aç", () => calistir(() => kurulumuTamamla(kod), (r) => setKodlar(r.kodlar)))}
    </div>
  );
}
