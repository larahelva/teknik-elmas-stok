// Teknik Elmas Stok – service worker
// Güvenlik gereği uygulama verileri (stok, ürün, kullanıcı sayfaları) ÖNBELLEĞE ALINMAZ.
// Sadece bağlantı yokken gösterilecek sayfa ve simgeler saklanır.
const SURUM = "te-stok-v1";
const ON_BELLEK = ["/cevrimdisi.html", "/icons/icon-192.png", "/marka/teknik-elmas-amblem.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(ON_BELLEK)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((adlar) => Promise.all(adlar.filter((a) => a !== SURUM).map((a) => caches.delete(a))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const istek = e.request;
  // Yalnızca sayfa gezinmeleri: önce ağ, ağ yoksa çevrimdışı sayfası
  if (istek.mode === "navigate") {
    e.respondWith(fetch(istek).catch(() => caches.match("/cevrimdisi.html")));
  }
});
