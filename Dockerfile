# Teknik Elmas – Stok Takip: canlı imaj (çok aşamalı)
# Hedefler:
#   uygulama  → yalnızca çalışan uygulama (küçük, root olmayan kullanıcı)
#   araclar   → veritabanı migration / ilk yönetici / veri taşıma için tam bağımlılıklar

FROM node:24-bookworm-slim AS bagimliliklar
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# prisma generate (postinstall) sırasında bağlantı adresi gerekmez ama yapılandırma okunur
ENV DATABASE_URL="postgresql://derleme:derleme@localhost:5432/derleme"
RUN npm ci

FROM bagimliliklar AS derleme
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx next build

FROM bagimliliklar AS araclar
COPY . .
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client && rm -rf /var/lib/apt/lists/*
CMD ["npx", "prisma", "migrate", "deploy"]

FROM node:24-bookworm-slim AS uygulama
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=derleme --chown=node:node /app/.next/standalone ./
COPY --from=derleme --chown=node:node /app/.next/static ./.next/static
COPY --from=derleme --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
