import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import { ServiceWorkerKaydi } from "@/components/pwa/ServiceWorkerKaydi";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Teknik Elmas Stok", template: "%s · Teknik Elmas Stok" },
  description: "Teknik Elmas stok takip uygulaması",
  applicationName: "Teknik Elmas Stok",
  // iPhone/iPad'de ana ekrana eklenince tam ekran açılsın
  appleWebApp: { capable: true, title: "TE Stok", statusBarStyle: "default" },
  // Ana ekran simgesi (adres değişirse iPhone eski önbelleği kullanmaz: sürüm eki)
  icons: { apple: [{ url: "/icons/apple-touch-icon-v2.png", sizes: "180x180", type: "image/png" }] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#023a63",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Nonce'lu CSP için tüm sayfalar istek anında oluşturulmalı (404/403 sayfaları dahil)
  await connection();
  return (
    <html lang="tr" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <ServiceWorkerKaydi />
      </body>
    </html>
  );
}
