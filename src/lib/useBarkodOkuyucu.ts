"use client";
import { useEffect, useRef } from "react";

/**
 * USB/Bluetooth barkod okuyucular klavye gibi davranır: karakterleri çok hızlı (tipik olarak
 * <30 ms arayla) yazar ve sonunda Enter gönderir. Bu hook, sayfanın herhangi bir yerinde
 * (örn. miktar alanına odaklıyken) yapılan okutmayı yakalar.
 *
 * `data-barkod-alani` özniteliği olan alanlar kendi Enter işlemini yaptığı için yok sayılır.
 */
export type OkutmaBilgisi = {
  kod: string;
  /** Karakterlerin yazıldığı alan ve okutmadan önceki değeri – geri yüklemek için */
  hedef: HTMLInputElement | HTMLTextAreaElement | null;
  oncekiDeger: string;
};

const MAKS_ARALIK_MS = 35;
const MIN_UZUNLUK = 4;

export function useBarkodOkuyucu(onOkutma: (b: OkutmaBilgisi) => void, etkin = true) {
  const cb = useRef(onOkutma);
  useEffect(() => {
    cb.current = onOkutma;
  });

  useEffect(() => {
    if (!etkin) return;
    let tampon = "";
    let son = 0;
    let ilk = 0;
    let hedef: HTMLInputElement | HTMLTextAreaElement | null = null;
    let oncekiDeger = "";

    function temizle() {
      tampon = "";
      hedef = null;
    }

    function tus(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      if (t?.closest("[data-barkod-alani]")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const simdi = performance.now();

      if (e.key === "Enter") {
        const ortalama = tampon.length > 1 ? (son - ilk) / (tampon.length - 1) : Infinity;
        if (tampon.length >= MIN_UZUNLUK && ortalama < MAKS_ARALIK_MS && simdi - son < 100) {
          e.preventDefault();
          e.stopPropagation();
          cb.current({ kod: tampon, hedef, oncekiDeger });
        }
        temizle();
        return;
      }
      if (e.key.length !== 1) return;

      if (!tampon || simdi - son > MAKS_ARALIK_MS * 3) {
        tampon = "";
        ilk = simdi;
        hedef = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement ? t : null;
        oncekiDeger = hedef?.value ?? "";
      }
      tampon += e.key;
      son = simdi;
    }

    window.addEventListener("keydown", tus, true);
    return () => window.removeEventListener("keydown", tus, true);
  }, [etkin]);
}
