# Canlıya alma – Oracle Cloud (ücretsiz) + Docker

Bu rehber uygulamayı internetten erişilebilir, HTTPS'li ve her gece yedeklenen bir sunucuya kurar.
Sunucuda dört konteyner çalışır: **db** (PostgreSQL, dışarıya kapalı), **app** (uygulama),
**caddy** (HTTPS – Let's Encrypt sertifikasını kendisi alır/yeniler) ve **yedek** (gece yedeği).

> Şirketin gizli bilgilerinin bulunduğu sunucuyla hiçbir bağlantısı yoktur.

---

## 1. Oracle Cloud hesabı

1. <https://www.oracle.com/cloud/free/> → **Start for free**.
2. **Home Region** sonradan değiştirilemez; ücretsiz sunucular yalnızca burada açılır. Frankfurt/Amsterdam
   yerine daha az kalabalık bir AB bölgesi seçin: **Sweden Central (Stockholm)**, **Italy Northwest (Milan)**
   veya **Spain Central (Madrid)**.
3. Kart doğrulaması ücret çekmez (geçici doğrulama tutarı iade edilir). Ücretli plana yükseltmeyin.

## 2. Sunucuyu oluşturma

Konsol → **Compute → Instances → Create instance**:

| Alan | Seçim |
|---|---|
| Name | `teknik-elmas-stok` |
| Image | **Canonical Ubuntu 24.04** |
| Shape | **Ampere → VM.Standard.A1.Flex**, 2 OCPU, 12 GB bellek (*Always Free-eligible* yazmalı) |
| Networking | Yeni VCN + public subnet, **Assign a public IPv4 address: açık** |
| SSH keys | **Generate a key pair for me → Save private key** (dosyayı kaybetmeyin) |
| Boot volume | Varsayılan (50 GB, ücretsiz) |

*"Out of capacity"* hatası alırsanız bir süre sonra tekrar deneyin ya da başka *Availability domain* seçin.

Oluşunca sayfadaki **Public IP address** değerini not edin (aşağıda `IP`).

### Port açma (80 ve 443)
Instance sayfası → **Subnet** → **Security List (Default)** → **Add Ingress Rules**:
- Source CIDR `0.0.0.0/0`, IP Protocol **TCP**, Destination port **80,443**
- Source CIDR `0.0.0.0/0`, IP Protocol **UDP**, Destination port **443**

## 3. Sunucuya bağlanma ve hazırlık (Mac Terminal)

```bash
chmod 600 ~/Downloads/ssh-key-*.key
ssh -i ~/Downloads/ssh-key-*.key ubuntu@IP
```

Sunucuda:
```bash
sudo apt update && sudo apt -y upgrade
sudo apt install -y docker.io docker-compose-v2 netfilter-persistent
# Oracle'ın Ubuntu imajı 22 dışındaki portları sunucu içinde de kapatır; 80/443'ü açın
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p udp --dport 443 -j ACCEPT
sudo netfilter-persistent save
sudo usermod -aG docker ubuntu && exit
```
(`exit` sonrası yeniden `ssh` ile bağlanın; böylece `sudo` olmadan `docker` kullanılabilir.)
Ubuntu güvenlik güncellemelerini kendiliğinden kurar (*unattended-upgrades*).

## 4. Uygulamayı gönderme (Mac)

```bash
cd ~/Projeler/teknik-elmas-stok
npm run paketle -- --veri      # --veri: Mac'teki verileri de taşır; boş kurulum için yazmayın
scp -i ~/Downloads/ssh-key-*.key ../teknik-elmas-paket.tar.gz ubuntu@IP:~
```

## 5. Kurulum (sunucu)

```bash
mkdir -p ~/teknik-elmas && tar -xzf ~/teknik-elmas-paket.tar.gz -C ~/teknik-elmas
cd ~/teknik-elmas/deploy
cp .env.ornek .env && nano .env
```

`.env` içinde:
- `ALAN_ADI` – alan adı hazır değilse IP'den: IP `1.2.3.4` ise **`1-2-3-4.sslip.io`**.
- `DB_SIFRE` – `openssl rand -hex 24` çıktısı.
- `GIZLI_ANAHTAR` – **Mac'teki `.env` dosyasındaki değerin aynısı** (veri taşınıyorsa şart; boş kurulumda `openssl rand -hex 32`).
- Boş kurulumda `SEED_YONETICI_SIFRE` (en az 10 karakter).

**A) Mac'teki verileri taşıyarak:**
```bash
docker compose up -d db
docker compose --profile araclar run --rm araclar \
  pg_restore -h db -U teknik_elmas -d teknik_elmas --no-owner --no-privileges /tasima/teknik_elmas.dump
docker compose --profile araclar run --rm araclar        # migration'lar (güncelse "No pending migrations")
docker compose up -d --build
rm -f tasima/teknik_elmas.dump ~/teknik-elmas-paket.tar.gz
```
`schema "public" already exists` uyarısı zararsızdır.

**B) Boş kurulum:**
```bash
docker compose --profile araclar run --rm araclar                       # tabloları oluşturur
docker compose --profile araclar run --rm araclar npx prisma db seed    # ilk yönetici
docker compose up -d --build
```

İlk derleme birkaç dakika sürer. Ardından **https://ALAN_ADI** açılır (sertifika ilk istekte alınır).
Durum ve kayıtlar: `docker compose ps`, `docker compose logs -f app caddy`.

## 6. Açmadan önce kontrol listesi

- [ ] İlk girişte yöneticiler **iki adımlı doğrulamayı** kurar (zorunlu; `IKI_ADIM_YONETICI_ZORUNLU=evet`).
- [ ] Örnek kullanıcılar (ayse.kaya, mehmet.demir, fatma.sahin, ali.yildiz) ortak şifreli **deneme hesaplarıdır**:
      Kullanıcılar sayfasından pasife alın ya da güçlü şifre verin.
- [ ] Gerçek çalışanlar için hesap açın; herkes kendi şifresini Hesabım'dan değiştirsin.
- [ ] Excel bağlantısı: adres `https://ALAN_ADI/api/excel/stok` olur (Mac'teki bulut Excel de bağlanabilir).
- [ ] Oracle konsolunda SSH (22) kuralını yalnızca kendi IP'nize daraltmanız önerilir.

## 7. Günlük işler

**Güncelleme** (Mac'te yeni paket hazırlayıp gönderdikten sonra, sunucuda):
```bash
tar -xzf ~/teknik-elmas-paket.tar.gz -C ~/teknik-elmas && cd ~/teknik-elmas/deploy
docker compose --profile araclar run --rm --build araclar   # yeni migration'lar
docker compose up -d --build
```

**Yedekler:** her gece 06:00'da (İstanbul) `deploy/yedekler/` klasörüne alınır, 14 gün saklanır.
Sunucu dışında da kopya bulundurun (ör. haftada bir Mac'e indirin):
```bash
scp -i ~/Downloads/ssh-key-*.key "ubuntu@IP:~/teknik-elmas/deploy/yedekler/*.dump" ~/Documents/TeknikElmasYedek/
```
Elle yedek: `docker compose exec yedek pg_dump -Fc -f /yedekler/elle_$(date +%Y%m%d).dump`

**Yedekten geri yükleme** (mevcut veriyi siler!):
```bash
docker compose stop app
docker compose --profile araclar run --rm -v "$PWD/yedekler:/yedekler" araclar \
  pg_restore -h db -U teknik_elmas -d teknik_elmas --clean --if-exists --no-owner --no-privileges /yedekler/DOSYA.dump
docker compose start app
```

**Alan adına geçiş:** DNS'te `stok.teknikelmas.com` için IP'yi gösteren bir **A kaydı** ekletin, `.env`
içindeki `ALAN_ADI`'yı değiştirin ve `docker compose up -d caddy app` çalıştırın.
