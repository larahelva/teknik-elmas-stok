"use client";
import { useSyncExternalStore } from "react";

type Ortam = "yuklu" | "ios" | "android" | "masaustu" | "bilinmiyor";

function ortamOku(): Ortam {
  if (window.matchMedia("(display-mode: standalone)").matches) return "yuklu";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "masaustu";
}

const abone = () => () => {};

/** Telefona/tablete "uygulama olarak ekleme" talimatı – cihaza göre. */
export function UygulamayiYukle() {
  const ortam = useSyncExternalStore<Ortam>(abone, ortamOku, () => "bilinmiyor");

  if (ortam === "bilinmiyor") return null;
  if (ortam === "yuklu") return <p className="text-emerald-700">✓ Uygulama olarak açtınız.</p>;

  return (
    <div className="space-y-3 text-slate-700">
      {ortam === "ios" && (
        <ol className="list-decimal space-y-1 pl-5">
          <li>Bu sayfayı <strong>Safari</strong> ile açın.</li>
          <li>
            Alttaki <strong>Paylaş</strong> düğmesine (kare ve yukarı ok) dokunun.
          </li>
          <li>
            <strong>Ana Ekrana Ekle</strong>’yi seçin, sonra <strong>Ekle</strong>’ye dokunun.
          </li>
        </ol>
      )}
      {ortam === "android" && (
        <ol className="list-decimal space-y-1 pl-5">
          <li>Bu sayfayı <strong>Chrome</strong> ile açın.</li>
          <li>Sağ üstteki <strong>⋮</strong> menüsüne dokunun.</li>
          <li>
            <strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong>’yi seçin.
          </li>
        </ol>
      )}
      {ortam === "masaustu" && (
        <p>
          Chrome veya Edge’de adres çubuğunun sağındaki <strong>yükle</strong> simgesine tıklayarak uygulamayı bilgisayara da
          ekleyebilirsiniz.
        </p>
      )}
      <p className="text-sm text-slate-500">Uygulama olarak eklemek için bağlantının https:// ile başlaması gerekir.</p>
    </div>
  );
}
