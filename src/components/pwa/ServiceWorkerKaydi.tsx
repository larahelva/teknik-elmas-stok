"use client";
import { useEffect } from "react";

/** Service worker'ı kaydeder (yalnızca güvenli bağlantıda: HTTPS veya localhost). */
export function ServiceWorkerKaydi() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((e) => {
      console.warn("Service worker kaydedilemedi:", e);
    });
  }, []);
  return null;
}
