#!/bin/zsh
# Geçici sunum: uygulamanın canlı sürümünü bu Mac'te başlatır ve Cloudflare
# geçici tüneliyle dışarıya açar. Ctrl+C ile her şey kapanır.
# Kalıcı kullanım için DEĞİLDİR (bkz. README – Dağıtım).
set -e
cd "$(dirname "$0")/.."

if ! pg_isready -q 2>/dev/null; then
  echo "Veritabanı kapalı, başlatılıyor…"
  brew services start postgresql@14 >/dev/null
  sleep 3
fi

if [ ! -f .next/standalone/server.js ]; then
  echo "Canlı sürüm bulunamadı, derleniyor (birkaç dakika sürer)…"
  npx next build
  cp -R public .next/standalone/
  mkdir -p .next/standalone/.next && cp -R .next/static .next/standalone/.next/
fi

set -a; source ./.env; set +a
IKI_ADIM_YONETICI_ZORUNLU=${IKI_ADIM_YONETICI_ZORUNLU:-hayir} NODE_ENV=production PORT=3001 HOSTNAME=127.0.0.1 node .next/standalone/server.js >/tmp/teknik-elmas-sunum.log 2>&1 &
SUNUCU=$!
trap 'kill $SUNUCU 2>/dev/null; echo "\nSunum kapatıldı."' EXIT INT TERM
sleep 2

echo ""
echo "Birazdan aşağıda https://….trycloudflare.com adresi görünecek."
echo "O adresi paylaşın. Kapatmak için: Ctrl+C"
echo ""
# caffeinate: sunum boyunca Mac uykuya geçmesin
caffeinate -dis /opt/homebrew/opt/cloudflared/bin/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:3001
