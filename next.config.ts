import type { NextConfig } from "next";

const canli = process.env.NODE_ENV === "production";

// Tüm yanıtlara eklenen güvenlik başlıkları. CSP (nonce'lu) src/proxy.ts içinde eklenir.
const GUVENLIK_BASLIKLARI = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Kamera sadece bu site için (barkod okuma); diğer cihaz erişimleri kapalı
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()",
  },
  // HTTPS zorunluluğu – yalnızca canlıda (geliştirmede http kullanılıyor)
  ...(canli ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

const nextConfig: NextConfig = {
  // Yanıtlarda "X-Powered-By: Next.js" gönderme (teknoloji bilgisini gizle)
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: GUVENLIK_BASLIKLARI },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  // Tüm sayfalar oturuma bağlı ve canlı stok verisi gösteriyor; bu yüzden
  // Cache Components kapalı, sayfalar her istekte sunucuda oluşturuluyor.
  cacheComponents: false,
  // Kendi sunucumuzda (Docker / npm run sunum) bağımsız çıktı ile çalışır.
  // Netlify kendi derleme biçimini kullandığı için orada kapalı (Netlify NETLIFY=true tanımlar).
  ...(process.env.NETLIFY ? {} : { output: "standalone" as const }),
  // Geliştirmede telefondan/tabletten erişim için bilgisayarın yerel IP adresi (.env → DEV_IZINLI_ADRESLER)
  allowedDevOrigins: (process.env.DEV_IZINLI_ADRESLER ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  experimental: {
    // forbidden() ile 403 sayfası
    authInterrupts: true,
  },
  serverExternalPackages: ["@node-rs/argon2", "pdfkit"],
  // PDF raporu için yazı tipleri ve logo bağımsız (standalone) çıktıya da kopyalansın
  outputFileTracingIncludes: {
    "/api/uretim-ihtiyaci": [
      "./node_modules/@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf",
      "./node_modules/@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf",
      "./node_modules/pdfkit/js/data/**",
      "./public/marka/teknik-elmas-logo.png",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
