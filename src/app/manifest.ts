import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Teknik Elmas Stok Takip",
    short_name: "TE Stok",
    description: "Teknik Elmas stok giriş/çıkış ve takip uygulaması",
    lang: "tr",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#023a63",
    icons: [
      { src: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png?v=2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Stok giriş / çıkış", short_name: "Stok", url: "/stok", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Ürünler", url: "/urunler", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
