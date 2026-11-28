#!/bin/zsh
# Sunucuya gönderilecek paketi hazırlar: ../teknik-elmas-paket.tar.gz
# İsteğe bağlı: --veri  → Mac'teki veritabanının kopyasını da (deploy/tasima/) pakete ekler.
set -e
cd "$(dirname "$0")/.."
if [ "$1" = "--veri" ]; then
  set -a; source ./.env; set +a
  mkdir -p deploy/tasima
  # Bağlantı adresindeki ?schema=… kısmı pg_dump'a verilmez
  pg_dump -Fc --no-owner --no-privileges -d "${DATABASE_URL%%\?*}" -f deploy/tasima/teknik_elmas.dump
  echo "Veritabanı kopyası alındı: deploy/tasima/teknik_elmas.dump"
fi
COPYFILE_DISABLE=1 tar -czf ../teknik-elmas-paket.tar.gz \
  --exclude=node_modules --exclude=.next --exclude=.git --exclude=.sertifika \
  --exclude=.env --exclude=deploy/.env --exclude=deploy/yedekler --exclude=src/generated \
  --exclude=coverage --exclude=.DS_Store --exclude=.claude \
  .
ls -lh ../teknik-elmas-paket.tar.gz
