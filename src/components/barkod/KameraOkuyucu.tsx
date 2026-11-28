"use client";
import { useEffect, useRef, useState } from "react";

type Props = { onSonuc: (kod: string) => void; onKapat: () => void };

/**
 * Telefon/tablet kamerasıyla barkod okuma (EAN-13, EAN-8, UPC-A, Code128, Code39, QR).
 * ZXing kütüphanesi sadece kamera açılınca yüklenir. Kamera yalnızca HTTPS (veya localhost) üzerinde çalışır.
 */
export function KameraOkuyucu({ onSonuc, onKapat }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [hata, setHata] = useState<string | null>(() =>
    typeof window !== "undefined" && !window.isSecureContext
      ? "Kamera yalnızca güvenli (https://) bağlantıda çalışır. Sistem yöneticinize başvurun."
      : null,
  );
  const [hazir, setHazir] = useState(false);
  /** "Tekrar dene" ile artar; kamera baştan başlatılır */
  const [deneme, setDeneme] = useState(0);
  const sonucCb = useRef(onSonuc);
  useEffect(() => {
    sonucCb.current = onSonuc;
  });

  useEffect(() => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return;
    let durdur: (() => void) | undefined;
    let iptal = false;

    // Kamera belirli sürede başlamazsa siyah ekranda bekletme
    const zamanAsimi = setTimeout(() => {
      if (!iptal) setHata("Kamera 10 saniyede başlatılamadı. Kapatıp tekrar deneyin; sorun sürerse sayfayı yenileyin.");
    }, 10_000);

    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
        const ipuclari = new Map<import("@zxing/library").DecodeHintType, unknown>([
          [
            DecodeHintType.POSSIBLE_FORMATS,
            [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.QR_CODE],
          ],
          // TRY_HARDER kullanılmıyor: @zxing/browser 0.2.x'te döndürme denemesi her karede
          // "Could not create a Canvas element" hatası veriyor; sürekli kamera taramasında gereksiz de.
        ]);
        const okuyucu = new BrowserMultiFormatReader(ipuclari, { delayBetweenScanAttempts: 100 });
        if (iptal || !video.current) return;
        const kontroller = await okuyucu.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } },
          video.current,
          (sonuc, _hata, k) => {
            if (!sonuc) return;
            k.stop();
            navigator.vibrate?.(80);
            sonucCb.current(sonuc.getText());
          },
        );
        clearTimeout(zamanAsimi);
        if (iptal) kontroller.stop();
        else {
          durdur = () => kontroller.stop();
          setHazir(true);
        }
      } catch (e) {
        clearTimeout(zamanAsimi);
        if (iptal) return;
        const ad = e instanceof DOMException ? e.name : e instanceof Error ? e.name : "";
        const ayrinti = e instanceof Error ? e.message : String(e);
        setHata(
          ad === "NotAllowedError"
            ? "Kamera izni verilmedi. iPhone: Ayarlar → Safari → Kamera → İzin Ver. Android: adres çubuğundaki kilit simgesi → İzinler → Kamera."
            : ad === "NotFoundError" || ad === "OverconstrainedError"
              ? "Bu cihazda kullanılabilir bir kamera bulunamadı."
              : ad === "NotReadableError"
                ? "Kamera başka bir uygulama tarafından kullanılıyor. Diğer uygulamaları kapatıp tekrar deneyin."
                : `Kamera açılamadı (${ad || "hata"}: ${ayrinti}).`,
        );
      }
    })();


    return () => {
      iptal = true;
      clearTimeout(zamanAsimi);
      durdur?.();
    };
  }, [deneme]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onKapat();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onKapat]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black" role="dialog" aria-modal="true" aria-label="Kamerayla barkod okut">
      <div className="flex items-center justify-between p-3 text-white">
        <p className="font-semibold">Barkodu çerçeveye getirin</p>
        <button type="button" onClick={onKapat} className="rounded-lg bg-white/15 px-4 py-2.5 font-semibold hover:bg-white/25">
          Kapat
        </button>
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={video} className="absolute inset-0 size-full object-cover" playsInline muted autoPlay />
        {!hata && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-44 w-[80%] max-w-md rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] ring-[3px] ring-white/90">
              <div className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-red-500" />
            </div>
          </div>
        )}
        {!hazir && !hata && <p className="absolute inset-x-0 bottom-8 text-center text-white">Kamera açılıyor…</p>}
        {hata && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            <div role="alert" className="max-w-sm space-y-4 rounded-xl bg-white p-5 text-center">
              <p className="font-medium text-red-700">{hata}</p>
              {window.isSecureContext && (
                <button
                  type="button"
                  onClick={() => {
                    setHata(null);
                    setHazir(false);
                    setDeneme((d) => d + 1);
                  }}
                  className="rounded-lg bg-marka-700 px-5 py-2.5 font-semibold text-white"
                >
                  Tekrar dene
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="p-3 text-center text-sm text-white/70">EAN-13, Code128 ve QR kodları desteklenir</p>
    </div>
  );
}
