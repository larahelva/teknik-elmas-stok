# Teknik Elmas – Stok Takip

Teknik Elmas için web tabanlı stok takip uygulaması. Bilgisayar, telefon ve tablette çalışır.

**Teknoloji:** Next.js 16 (App Router) · TypeScript · Prisma 7 + PostgreSQL · Tailwind CSS 4 · Zod · argon2

> Geliştirme aşamaları: 1) Kurulum, giriş, roller ✅ · 2) Ürünler ✅ · 3) Stok giriş/çıkış ✅ · 4) Hareket geçmişi ✅
> · 5) Teslimat takvimi ✅ · 6) Üretim ihtiyacı ✅ · 7) Ana sayfa, PWA, kişiye özel yetkiler ✅

---

## Gereksinimler

- Node.js 22 veya üzeri (geliştirmede 24 kullanıldı)
- PostgreSQL 14 veya üzeri

> ⚠️ **macOS:** Projeyi iCloud ile eşitlenen bir klasörde (Masaüstü / Belgeler) tutmayın.
> iCloud `node_modules` dosyalarını buluta taşıyıp derlemeyi kilitliyor. Bu proje `~/Projeler` altında duruyor.

## Geliştirme ortamı

```bash
# 1. Bağımlılıklar (Prisma istemcisi de otomatik üretilir)
npm install

# 2. Veritabanları
createdb teknik_elmas
createdb teknik_elmas_test

# 3. Ortam değişkenleri
cp .env.example .env      # sonra .env içini doldurun

# 4. Şema + ilk yönetici + varsayılan birimler
npm run db:migrate
npm run db:seed

# 5. (İsteğe bağlı) örnek kullanıcılar
npm run db:ornek

# 6. Çalıştır → http://localhost:3000
npm run dev
```

### .env değişkenleri

| Değişken | Açıklama |
|---|---|
| `DATABASE_URL` | PostgreSQL bağlantı adresi |
| `TEST_DATABASE_URL` | Testler için ayrı veritabanı (testler içini silebilir) |
| `SEED_YONETICI_KULLANICI_ADI` | İlk yöneticinin kullanıcı adı |
| `SEED_YONETICI_AD_SOYAD` | İlk yöneticinin adı |
| `SEED_YONETICI_SIFRE` | İlk yöneticinin şifresi (en az 10 karakter). Yönetici zaten varsa şifresi **değiştirilmez**. |
| `SEED_ORNEK_SIFRE` | Örnek kullanıcıların ortak şifresi (yalnızca geliştirme) |
| `OTURUM_SURESI_GUN` | Oturumun en fazla kaç gün açık kalacağı (varsayılan 7) |
| `OTURUM_BOSTA_DAKIKA` | Bu kadar dakika işlem yapılmazsa oturum kapanır (varsayılan 120) |
| `DEV_IZINLI_ADRESLER` | Yalnızca geliştirme: telefondan erişim için bilgisayarın yerel IP adresi |

> Bağlantı adreslerinin sonundaki `options=-c%20TimeZone%3DUTC` parametresi, veritabanı oturumunun saat
> dilimini UTC'ye sabitler. Sunucunun saat dilimi ne olursa olsun saatler doğru kaydedilir; bu parametreyi silmeyin.

### Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Testler (Vitest) |
| `npm run typecheck` | TypeScript kontrolü |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Şema değişikliğinden yeni migration üretir ve uygular |
| `npm run db:seed` | İlk yönetici + varsayılan birimler |
| `npm run db:ornek` | Örnek veri (canlıda çalışmaz) |

### Telefondan deneme

Telefonda kamerayla barkod okutmak HTTPS gerektirir:

```bash
npx next dev --experimental-https -H 0.0.0.0
```

Telefondan `https://<bilgisayarın-yerel-ip-adresi>:3000` adresini açın ve sertifika uyarısını kabul edin.

---

## Canlıya alma – internetten erişim (önerilen)

**Seçilen yol: Netlify + Neon (ücretsiz, sunucu bakımı yok)** → adım adım rehber: **[deploy/NETLIFY.md](deploy/NETLIFY.md)**.
`netlify.toml` derleme ayarlarını içerir; her `git push` sonrası migration'lar uygulanıp yayına alınır.
Hatalı giriş sınırı veritabanında tutulur (`giris_denemesi` tablosu), böylece birden çok sunucu örneğinde de geçerlidir.

Alternatif (kendi sunucunuz): **[deploy/KURULUM.md](deploy/KURULUM.md)** (Oracle Cloud ücretsiz sunucu + Docker).
`deploy/` klasöründe hazır `docker-compose.yml` (PostgreSQL, uygulama, Caddy ile otomatik HTTPS, gece yedeği) bulunur.
Mac'ten sunucuya paket: `npm run paketle` (verilerle birlikte: `npm run paketle -- --veri`).

**Geçici gösterim:** `npm run sunum` uygulamayı bu Mac'te canlı modda başlatır ve Cloudflare'in geçici tüneliyle
`https://….trycloudflare.com` adresinden dışarıya açar (Ctrl+C ile kapanır; Mac açık kalmalı, adres her seferinde değişir).
Yalnızca kısa süreli gösterim içindir.

## İki adımlı doğrulama

- Girişte şifreden sonra telefondaki doğrulama uygulamasının (Google/Microsoft Authenticator) 6 haneli kodu istenir.
  Şifre doğru olsa bile kod girilene kadar oturum hiçbir sayfaya erişim vermez (10 dakika içinde girilmeli).
- **Yöneticiler için zorunludur** (canlıda varsayılan; `IKI_ADIM_YONETICI_ZORUNLU=hayir` ile kapatılabilir, önerilmez).
  Kurmamış yönetici giriş yapınca kurulum sayfasına yönlendirilir. Çalışanlar isterse Hesabım'dan açar.
- Kurulumda 10 **kurtarma kodu** bir kez gösterilir; telefon kaybolursa her biri bir kez giriş için kullanılabilir.
  Yönetici, Kullanıcılar sayfasından başka bir kullanıcının doğrulamasını **sıfırlayabilir** (oturumları da kapanır).
- Gizli anahtarlar veritabanında `GIZLI_ANAHTAR` ile AES-256-GCM şifreli; kurtarma kodlarının yalnızca özeti saklanır.
  Aynı kod iki kez kabul edilmez; 5 hatalı koddan sonra 5 dakika beklenir. Açma/kapatma/sıfırlama, hatalı kod ve
  kurtarma kodu kullanımı denetim kaydına yazılır.
- **Veriler başka sunucuya taşınırken `GIZLI_ANAHTAR` aynı kalmalıdır**, yoksa doğrulama açık kullanıcılar giriş yapamaz
  (yönetici sıfırlayarak çözer).

## Canlıya alma (şirket sunucusu)

1. Sunucuya Node.js 22+ ve PostgreSQL kurun. Bir veritabanı ve o veritabanına yetkili bir kullanıcı oluşturun.
2. Projeyi sunucuya kopyalayın ve `.env` dosyasını oluşturun. Güçlü bir `SEED_YONETICI_SIFRE` verin.
3. Derleyin ve veritabanını hazırlayın:
   ```bash
   npm ci
   npm run db:deploy     # migration'ları uygular (veri silmez)
   npm run db:seed       # ilk yönetici
   npm run build
   ```
4. Çalıştırın:
   ```bash
   NODE_ENV=production PORT=3000 node .next/standalone/server.js
   ```
   `output: "standalone"` kullanıldığı için `public/` ve `.next/static/` klasörlerini
   `.next/standalone/` altına kopyalayın. Sunucu yeniden başladığında uygulama kendiliğinden açılsın
   diye bir servis yöneticisi kullanın (Linux'ta systemd, Windows'ta NSSM ya da pm2).
5. **HTTPS zorunludur.** Oturum çerezi canlıda yalnızca HTTPS üzerinden gönderilir. Telefon kamerası da
   HTTPS ister. Uygulamanın önüne nginx, Caddy ya da IIS koyun ve şirket içi bir sertifika ile yayınlayın.
6. Yedekleme için `pg_dump` ile her gece veritabanı yedeği alın.

**Güncelleme:** Kodu çekin, ardından `npm ci && npm run db:deploy && npm run build` çalıştırın ve servisi yeniden başlatın.

---

## Kullanıcılar ve yetkiler (`/yonetim/kullanicilar`)

- **Yönetici** her zaman bütün yetkilere sahiptir.
- **Çalışan** varsayılan olarak şunları yapabilir: stok giriş/çıkış, ürünleri görme/ekleme/düzenleme, teslimat
  takvimini görme ve teslimat durumunu değiştirme (teslim edildi dahil).
- Yönetici, her çalışan için **Yetkiler** düğmesiyle kişiye özel izin seti tanımlayabilir (ör. yalnızca stok
  giriş/çıkış; ya da hareket geçmişi ve üretim ihtiyacını görme). Değişiklik hemen geçerli olur; menü ve sayfalar
  buna göre daralır, sunucu tarafındaki kontroller de bu izinleri kullanır.
- Kullanıcı yönetimi, denetim kayıtları ve Excel bağlantı anahtarları **yalnızca yöneticilere** açıktır; çalışana
  verilemez. Yetki değişiklikleri denetim kaydına yazılır.

## Ana sayfa

Yetkiye göre: stok giriş/çıkış kısayolu, kritik stoktaki ürünler, önümüzdeki 7 günün teslimatları, eksik ürünü
olan teslimatlar ve son 10 stok hareketi (hareket geçmişi yetkisi olmayan çalışan yalnızca kendi işlemlerini görür).

## Hareket geçmişi ve dışa aktarma (`/hareketler`, yönetici)

- Filtreler: ürün (ad/no/barkod), işlemi yapan, işlem türü, tarih aralığı (İstanbul saatine göre; bitiş günü dahil).
- **Excel indir / CSV:** Seçili filtrelerle en fazla 50.000 satır indirilir. Excel'de tarih ve sayılar gerçek
  tarih/sayı hücresidir; çıkışlar eksi işaretlidir, böylece toplam alınınca net değişim çıkar. CSV, Türkçe Excel
  biçimindedir (UTF-8, `;` ayırıcı, ondalıkta virgül). Hücrelerde formül enjeksiyonuna karşı önlem alınmıştır.
- Her dışa aktarma denetim kayıtlarına yazılır (kim, ne zaman, hangi filtrelerle, kaç satır).

## Canlı Excel bağlantısı (`/yonetim/excel`, yönetici)

Excel, güncel stok listesini sunucudan kendiliğinden çeker (Power Query → *Veri → Web'den*):
1. Yönetici, Excel bağlantısı sayfasında bilgisayar başına bir **anahtar** oluşturur. Anahtar yalnızca bir
   kez gösterilir; veritabanında anahtarın kendisi değil, yalnızca SHA-256 özeti saklanır.
2. Excel'de *Veri → Web'den* → adres: `https://<sunucu>/api/excel/stok` → kimlik doğrulama **Temel**:
   kullanıcı adı `excel`, parola anahtar → **Stok** tablosunu yükle.
3. Sorgu özelliklerinde "Her 1 dakikada bir yenile" ve "Dosyayı açarken yenile" seçilir.

Anahtar yalnızca stok listesini **okur**. Kullanılmayan anahtar iptal edilir. Geçersiz ya da iptal edilmiş
anahtarla yapılan denemeler denetim kayıtlarına düşer.

## Teslimat takvimi (`/teslimatlar`)

- Aylık, haftalık ve liste görünümü (telefonda varsayılan liste). Renkler: planlandı (mavi), hazırlanıyor
  (turuncu), teslim edildi (yeşil), iptal (gri). **Stok yetmeyen** teslimatlar kırmızı ve ⚠ işaretlidir.
- Stok yeterliliği: açık teslimatlar (planlandı/hazırlanıyor) teslim tarihine göre sıralanır, mevcut stok
  sırayla bu teslimatlara ayrılır; stoğun yetmediği teslimat işaretlenir (`src/server/uretim/eksikHesabi.ts`).
- Yetkiler: teslimat ekleme/düzenleme/silme yönetici; görüntüleme ve durum değiştirme (teslim edildi dahil)
  herkes.
- **Teslim edildi:** Onay penceresinde düşülecek stoklar gösterilir. Onaylanınca bütün kalemlerin stok
  çıkışı **tek transaction'da** yapılır. Bir ürünün stoğu yetmezse hiçbir çıkış yapılmaz (stok eksiye
  düşemez). Teslimat satırı kilitlendiği için aynı teslimat iki kez teslim edilemez. Teslim edilmiş teslimat
  düzenlenemez/silinemez; çıkış hareketleri teslimata bağlıdır.

## Üretim ihtiyacı (`/uretim-ihtiyaci`, yönetici)

- Varsayılan aralık: bugünden 30 gün sonrasına kadar; başlangıç boşsa **gecikmiş açık teslimatlar da dahildir**.
- Hesap: bitiş tarihine kadarki bütün açık teslimatlar tarih sırasıyla mevcut stoktan düşülür (aralıktan önceki
  teslimatlar stoğu önce tüketir). Çıktı: ürün, ihtiyaç, mevcut stok, eksik, üretilecek, ilk ihtiyaç tarihi;
  ayrıca hangi teslimatta hangi ürünün eksik kalacağı.
- **Minimum stok seviyesini de tamamla** seçeneği: teslimatlardan sonra minimumun altına düşecek ürünler (ve
  teslimatı olmayan kritik ürünler) üretim listesine eklenir.
- **Yazdır** (tarayıcı), **PDF** (A4 yatay, logolu, Türkçe karakterler için Noto Sans gömülü) ve **Excel**
  (iki sayfa: ürünler, teslimat bazında eksikler). Dışa aktarmalar denetim kaydına yazılır.

## Telefona uygulama olarak ekleme (PWA)

Uygulama mağazaya yüklenmez; telefonda ve tablette **PWA** olarak kullanılır.
- **iPhone/iPad:** Safari → Paylaş → *Ana Ekrana Ekle*
- **Android:** Chrome → ⋮ → *Uygulamayı yükle*

Kurulum için uygulamanın HTTPS ile açılması gerekir. Talimatlar uygulamada **Hesabım** sayfasında da var.
Güvenlik gereği service worker stok ve ürün verilerini **önbelleğe almaz**. Bağlantı koptuğunda yalnızca
"Sunucuya bağlanılamıyor" sayfasını gösterir (`public/sw.js`, `public/cevrimdisi.html`).

## Bilinen durumlar ve sonraki adımlar

- Teslim edilmiş bir teslimat geri alınamaz; yanlışlıkla işaretlenirse yönetici stok girişiyle düzeltir.
- Yetkisiz sayfalar "erişim yetkiniz yok" ekranını gösterir; sayfalar akışla gönderildiği için HTTP durum kodu
  200 olabilir (içerik yine gösterilmez). API uçları gerçek 403 döner.
- Kamera ile okuma iPhone'da çalışıyor; gerçek barkodla saha testi yapılmalı.
- Canlı Excel bağlantısı gerçek Excel'de (Power Query) test edilmeli. **Mac'teki/tarayıcıdaki Excel** Power Query'yi
  Microsoft'un bulutunda çalıştırır; şirket içi bir adrese (192.168.x.x) bağlanamaz ("on-premises data gateway"
  hatası). Uygulama internetten erişilebilir olunca bu sorun kalkar; şirket içinde Windows masaüstü Excel kullanılmalı.
- Docker kurulumu (deploy/) bu Mac'te Docker olmadığı için ilk kez sunucuda denenecek.

**Bilinen durum:** Geliştirme ortamında (`npm run dev:https`, kendi ürettiğimiz test sertifikasıyla)
iPhone ana ekran simgesi logo yerine "T" harfi olarak görünüyor. Simge dosyaları doğru adreslerde sunuluyor;
şirket sunucusunda gerçek bir sertifikayla yeniden kontrol edilecek.

## Güvenlik

**Uygulamada bulunan önlemler**
- Şifreler argon2id ile saklanır. 5 hatalı denemeden sonra giriş 5 dakika kilitlenir.
- Oturumlar veritabanında tutulur; tarayıcıdaki çerez `HttpOnly` ve `SameSite=Lax` özelliklidir, canlıda
  yalnızca HTTPS ile gönderilir (`Secure`). Oturum en fazla 7 gün açık kalır. 120 dakika işlem yapılmazsa
  kapanır. Pasife alınan ya da şifresi sıfırlanan kullanıcının bütün oturumları hemen kapanır.
- Bütün yetki kontrolleri sunucu tarafında, her sayfada ve her işlemde yapılır.
- SQL sorguları parametrelidir. Formlar hem tarayıcıda hem sunucuda (Zod) doğrulanır.
- Güvenlik başlıkları: her istekte nonce'lu **Content-Security-Policy**, HSTS (canlıda),
  `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`
  (yalnızca kamera, yalnızca bu site için). `X-Powered-By` gönderilmez.
- **Denetim kayıtları** (`/yonetim/denetim`, yalnızca yönetici): başarılı ve hatalı girişler, engellenen
  girişler, çıkışlar, oturum zaman aşımları, yetkisiz erişim denemeleri, kullanıcı/ürün/kategori/birim
  değişiklikleri, şifre sıfırlamalar. Kimin yaptığı, tarih-saat ve IP kaydedilir. Kayıtlar uygulamadan
  silinemez. Stok hareketleri ayrıca kendi tablosunda kişi ve tarih bilgisiyle tutulur.

**Sunucu tarafında yapılması önerilenler (aynı sunucuda gizli veri varsa)**
- Uygulamayı ayrı bir sanal makinede (VM) ya da konteynerde çalıştırın. Bu mümkün değilse, uygulama
  yalnızca kendi klasörüne erişebilen ayrı bir işletim sistemi kullanıcısıyla çalışmalıdır.
- PostgreSQL'de yalnızca `teknik_elmas` veritabanına yetkili ayrı bir kullanıcı açın. Veritabanı yalnızca
  `localhost` üzerinden bağlantı kabul etsin.
- Güvenlik duvarında dışarıya yalnızca 443 (HTTPS) portunu açın. Uygulamanın internete çıkışa ihtiyacı yoktur.
- `.env` dosyasını yalnızca uygulama kullanıcısı okuyabilsin (`chmod 600`).
- Uygulamayı internete açmayın; şirket ağından ya da VPN üzerinden erişin.
- Düzenli işletim sistemi ve paket güncellemesi yapın, her gece `pg_dump` ile yedek alın.
  Yedekleri de gizli veri olarak saklayın.
- `npm audit` çıktısındaki 3 yüksek seviyeli uyarı, yalnızca kurulum sırasında çalıştırılan `prisma`
  komut satırı aracının bir alt paketinden (`effect`) gelir; kullanıcı isteklerinin geçtiği kodda yer almaz.

## Mimari notlar

- **Kimlik doğrulama:** Kullanıcı adı ve şifre ile giriş yapılır, şifreler argon2id ile saklanır. Oturum
  veritabanında tutulur. Çerezde rastgele bir token durur, veritabanında yalnızca bu token'ın SHA-256
  özeti saklanır. Bir kullanıcı pasife alındığında ya da şifresi sıfırlandığında oturumları hemen kapanır.
  Aynı IP ve kullanıcı adıyla 5 hatalı denemeden sonra giriş 5 dakika kilitlenir.
- **Yetkiler:** `src/lib/auth/yetkiler.ts` izin ↔ rol tablosunu tutar. Her sayfa ve her Server Action
  sunucu tarafında `izinGerekli(...)` çağırır; arayüzde butonların gizlenmesi yalnızca kolaylık içindir.
  `src/proxy.ts` sadece çerezi olmayan isteği giriş sayfasına yönlendirir.
- **Stok:** `Urun.mevcutStok` elle düzenlenmez, yalnızca `StokHareketi` kayıtlarıyla değişir. Tüm
  hareketler `src/server/stok/hareket.ts` üzerinden geçer: ürün satırı `SELECT … FOR UPDATE` ile kilitlenir
  ve stok güncellemesi ile hareket kaydı aynı transaction içinde yazılır. Stok eksiye düşemez. Yeni ürünün
  açılış stoğu da "Açılış stoğu" açıklamalı bir giriş hareketi olarak kaydedilir.
- **Kritik stok:** Mevcut stok minimum seviyenin *altına* düştüğünde (mevcut < minimum) ürün kritik sayılır.
- **Ürün silme:** Yalnızca hiç stok hareketi ve teslimat kaydı olmayan ürünler silinebilir. Diğerleri pasife
  alınır; pasif ürünlere stok hareketi yapılamaz ama geçmiş kayıtları korunur.
- **Testler:** `npm test` birim testlerini ve `TEST_DATABASE_URL` veritabanında çalışan entegrasyon testlerini
  (eşzamanlı stok hareketleri dahil) çalıştırır. `TEST_DATABASE_URL` tanımlı değilse veritabanı testleri atlanır.
- **Saat ve sayılar:** Saatler veritabanında UTC olarak saklanır ve Europe/Istanbul saatiyle gösterilir
  (`src/lib/format.ts`). Teslim tarihleri saatsiz gün olarak tutulur.

## Stok giriş / çıkış ekranı (`/stok`)

- **USB/Bluetooth barkod okuyucu:** Okuyucu klavye gibi çalışır. Sayfa açılınca barkod alanı seçili gelir;
  okutun, ürün gelir. İmleç miktar ya da açıklama alanındayken okutma yapılırsa da yakalanır: okuyucu çok hızlı
  yazar (<35 ms) ve Enter gönderir (`src/lib/useBarkodOkuyucu.ts`). Okuyucuyu **Enter (CR) son ekiyle**
  çalışacak şekilde ayarlayın; çoğu okuyucunun varsayılan ayarı budur.
- **Kamera:** EAN-13, EAN-8, UPC-A, Code128, Code39 ve QR okunur (ZXing). Kamera yalnızca **HTTPS** üzerinde
  (veya bilgisayarın kendisinde `localhost`) açılır.
- **Elle giriş:** Ürün no, barkod ya da ürün adı yazıldıkça öneriler çıkar (Türkçe karakter duyarsız:
  "tas" yazınca "Taşlama" bulunur). Ok tuşları + Enter ile seçilir.
- Yetersiz stokta kaydet düğmesi kapanır, sunucu da ayrıca reddeder. Sayım düzeltmesini yalnızca yönetici yapabilir:
  sayılan gerçek miktar girilir, fark kaydedilir.

## Klasör yapısı

```
prisma/            şema, migration'lar, seed.ts, seed-ornek.ts
src/app/(auth)/    giriş sayfası
src/app/(app)/     giriş gerektiren sayfalar (menülü kabuk)
src/components/    arayüz bileşenleri (ui/, kabuk/)
src/lib/           auth/, validasyon/ (Zod şemaları), format.ts, db.ts
src/server/        iş mantığı servisleri
tests/             Vitest testleri
```
