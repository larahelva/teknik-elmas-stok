#!/bin/bash
# Her gece 03:00 UTC'de (İstanbul 06:00) pg_dump yedeği alır, 14 günden eskileri siler.
set -u
echo "Yedekleme servisi başladı."
while true; do
  simdi=$(date -u +%H%M)
  if [ "$simdi" = "0300" ]; then
    dosya="/yedekler/teknik_elmas_$(date -u +%Y%m%d_%H%M).dump"
    if pg_dump -Fc -f "$dosya.tmp"; then
      mv "$dosya.tmp" "$dosya"
      echo "Yedek alındı: $dosya"
    else
      rm -f "$dosya.tmp"
      echo "HATA: yedek alınamadı"
    fi
    find /yedekler -name 'teknik_elmas_*.dump' -mtime +14 -delete
    sleep 61
  fi
  sleep 30
done
