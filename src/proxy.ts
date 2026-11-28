import { NextResponse, type NextRequest } from "next/server";

// 1) Her sayfa isteğine nonce'lu İçerik Güvenlik Politikası (CSP) ekler.
// 2) İyimser kontrol: oturum çerezi yoksa giriş sayfasına yönlendirir.
//    Asıl doğrulama (oturum geçerli mi, kullanıcı aktif mi, yetkisi var mı)
//    her sayfada ve Server Action'da sunucu tarafında yapılır.
const CEREZ = "te_oturum";
// /api/excel: Excel oturum çerezi kullanamaz; kendi anahtar kontrolünü yapar
const ACIK_YOLLAR = ["/giris", "/api/excel"];

export function cspOlustur(nonce: string, gelistirme: boolean) {
  return [
    "default-src 'self'",
    // 'strict-dynamic': nonce'lu betiklerin yüklediği betikler (örn. kamera okuyucu) çalışabilir
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${gelistirme ? " 'unsafe-eval'" : ""}`,
    // Satır içi stil özniteliklerine (next/image vb.) izin; betik değil, düşük risk
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    // data: FullCalendar'ın gömülü simge yazı tipi (ileri/geri okları) için
    "font-src 'self' data:",
    `connect-src 'self'${gelistirme ? " ws: wss:" : ""}`,
    "media-src 'self' blob:",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(gelistirme ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const acik = ACIK_YOLLAR.some((y) => pathname === y || pathname.startsWith(`${y}/`));

  if (!acik && !req.cookies.has(CEREZ)) {
    const url = new URL("/giris", req.nextUrl);
    if (pathname !== "/") url.searchParams.set("donus", pathname + search);
    return NextResponse.redirect(url);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = cspOlustur(nonce, process.env.NODE_ENV === "development");
  const istekBasliklari = new Headers(req.headers);
  istekBasliklari.set("x-nonce", nonce);
  istekBasliklari.set("Content-Security-Policy", csp);

  const yanit = NextResponse.next({ request: { headers: istekBasliklari } });
  yanit.headers.set("Content-Security-Policy", csp);
  // Uygulama sayfaları başka sitelerce yüklenemesin. (Simge/manifest dosyalarına uygulanmaz:
  // iPhone ana ekran simgesini sayfadan bağımsız bir sistem servisiyle indirir.)
  yanit.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return yanit;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|marka/|sw.js|cevrimdisi.html|.*\\.(?:png|svg|ico|webp|jpg)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
