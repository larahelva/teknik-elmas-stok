# Canlıya alma – Netlify + Neon (ücretsiz)

Uygulama **Netlify**'da, veritabanı **Neon**'da (ücretsiz PostgreSQL) çalışır. Sunucu bakımı yoktur;
HTTPS ve adres (`….netlify.app`) hazır gelir. Kod GitHub üzerinden Netlify'a gider: her `git push`
sonrası Netlify yeniden derler, bekleyen veritabanı migration'larını uygular ve yayına alır.

> Docker/Oracle kurulumu (`deploy/KURULUM.md`) alternatif olarak duruyor; ikisini aynı anda kullanmayın.

---

## 1. Neon – veritabanı

1. <https://neon.tech> → **Sign up** (GitHub hesabıyla girilebilir; kart istemez).
2. **Create project**: ad `teknik-elmas`, Postgres sürümü varsayılan,
   bölge **AWS Europe Central 1 (Frankfurt)**.
3. Proje sayfası → **Connect** düğmesi. İki adres alın:
   - **Connection pooling açık** → bu `DATABASE_URL` (adreste `-pooler` geçer)
   - **Connection pooling kapalı** → bu `DIRECT_URL`

   İkisi de `?sslmode=require` ile biter; olduğu gibi kullanın. Neon saat dilimi zaten UTC'dir.

Bu adresler şifre içerir: kimseyle paylaşmayın, sohbete yapıştırmayın.

## 2. Verileri Neon'a taşıma (Mac)

Mac'teki tüm kayıtları (ürünler, stok hareketleri, kullanıcılar…) taşımak için Terminal'de:

```bash
cd ~/Projeler/teknik-elmas-stok
read -s "NEON?Neon DIRECT_URL: " && echo
( set -a; source .env; pg_dump -Fc --no-owner --no-privileges -d "${DATABASE_URL%%\?*}" ) \
  | pg_restore --no-owner --no-privileges -d "$NEON"
DATABASE_URL="$NEON" npx prisma migrate status
```

`read -s` adresi ekranda göstermeden alır. Son komut "Database schema is up to date" demeli.

**Boş başlamak isterseniz** (yalnızca ilk yönetici hesabı):
```bash
DATABASE_URL="$NEON" npx prisma migrate deploy
DATABASE_URL="$NEON" npx prisma db seed
```

## 3. Kodu GitHub'a koyma

1. <https://github.com> → **New repository** → ad `teknik-elmas-stok`, **Private** (gizli) seçin,
   başka hiçbir şey eklemeyin (README, .gitignore yok).
2. Mac'te (Claude commit'i hazırlar; gönderme/push sizin GitHub girişinizle olur):
   ```bash
   cd ~/Projeler/teknik-elmas-stok
   git remote add origin https://github.com/KULLANICI_ADINIZ/teknik-elmas-stok.git
   git push -u origin main
   ```
   Şifre sorulursa GitHub şifresi değil **Personal access token** istenir; ya da GitHub Desktop
   uygulamasıyla "Publish repository" deyin.

`.env`, sertifikalar ve yedekler `.gitignore` sayesinde GitHub'a **gitmez**.

## 4. Netlify – site

1. <https://app.netlify.com> → **Sign up** (GitHub ile). Ücretsiz plan.
2. **Add new project → Import an existing project → GitHub** → `teknik-elmas-stok` deposunu seçin.
3. Derleme ayarları `netlify.toml`'dan otomatik gelir; değiştirmeyin.
4. **Environment variables** (Deploy'dan önce, "Add environment variables"):

   | Anahtar | Değer |
   |---|---|
   | `DATABASE_URL` | Neon pooled adresi |
   | `DIRECT_URL` | Neon doğrudan adres |
   | `GIZLI_ANAHTAR` | Mac'teki `.env` dosyasındaki değerin **aynısı** (veri taşındıysa şart) |
   | `IKI_ADIM_YONETICI_ZORUNLU` | `evet` |
   | `OTURUM_SURESI_GUN` | `7` |
   | `OTURUM_BOSTA_DAKIKA` | `120` |

   `DATABASE_URL`, `DIRECT_URL`, `GIZLI_ANAHTAR` için **"Contains secret values"** işaretleyin.
5. **Deploy**. İlk derleme 3–5 dakika sürer. Bitince adres görünür:
   `https://RASTGELE-AD.netlify.app` → **Site configuration → Change site name** ile
   `teknik-elmas-stok.netlify.app` gibi bir ad verebilirsiniz.

## 5. Açmadan önce kontrol listesi

- [ ] Yönetici ilk girişte **iki adımlı doğrulamayı** kurar (telefonda Google/Microsoft Authenticator).
- [ ] Örnek kullanıcılar (ayse.kaya, mehmet.demir, fatma.sahin, ali.yildiz) ortak şifreli deneme
      hesaplarıdır → Kullanıcılar sayfasından pasife alın ya da güçlü şifre verin.
- [ ] Gerçek çalışanlar için hesap açın; herkes kendi şifresini Hesabım'dan değiştirsin.
- [ ] Excel: Veri → Web'den → `https://SITE-ADI.netlify.app/api/excel/stok` (Mac/bulut Excel de çalışır).
- [ ] Telefonlarda siteyi açıp **Ana Ekrana Ekle** (uygulama gibi çalışır).

## 6. Günlük işler

**Güncelleme:** değişiklik commit edilip `git push` yapılınca Netlify kendiliğinden yayınlar
(Netlify → Deploys sayfasında izlenir). Hatalı bir yayında **Deploys → önceki sürüm → Publish deploy**
ile eski sürüme dönülür.

**Yedek:** Neon kısa süreli geri alma sunar (Neon → Backup & Restore). Ayrıca düzenli olarak
(ör. haftada bir) Mac'e tam yedek alın:
```bash
read -s "NEON?Neon DIRECT_URL: " && echo
mkdir -p ~/Documents/TeknikElmasYedek
pg_dump -Fc --no-owner --no-privileges -d "$NEON" -f ~/Documents/TeknikElmasYedek/teknik_elmas_$(date +%Y%m%d).dump
```

**Ücretsiz plan sınırları:** Neon'da 0,5 GB veri (bu uygulama için yıllarca yeter); bir süre
kullanılmayınca veritabanı uyur, ilk açılış 1–2 sn gecikebilir. Netlify'ın ücretsiz kredisi
küçük bir şirket içi uygulama için yeterlidir; Netlify → Usage sayfasından izlenebilir.

**Alan adı:** Netlify → Domain management → Add a domain → `stok.teknikelmas.com`; söylenen
CNAME kaydını alan adı yöneticisine ekletin. HTTPS sertifikası otomatik gelir.
