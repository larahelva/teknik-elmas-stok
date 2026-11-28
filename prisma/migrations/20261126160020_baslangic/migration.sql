-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('YONETICI', 'CALISAN');

-- CreateEnum
CREATE TYPE "HareketTuru" AS ENUM ('GIRIS', 'CIKIS', 'SAYIM_DUZELTME');

-- CreateEnum
CREATE TYPE "TeslimatDurumu" AS ENUM ('PLANLANDI', 'HAZIRLANIYOR', 'TESLIM_EDILDI', 'IPTAL');

-- CreateTable
CREATE TABLE "kullanici" (
    "id" TEXT NOT NULL,
    "kullaniciAdi" TEXT NOT NULL,
    "adSoyad" TEXT NOT NULL,
    "sifreHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL DEFAULT 'CALISAN',
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncellenme" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kullanici_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oturum" (
    "id" TEXT NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "bitis" TIMESTAMP(3) NOT NULL,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "oturum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kategori" (
    "id" TEXT NOT NULL,
    "ad" TEXT NOT NULL,

    CONSTRAINT "kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "birim" (
    "id" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "kisaltma" TEXT NOT NULL,
    "ondalikIzinli" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "birim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "urun" (
    "id" TEXT NOT NULL,
    "urunNo" TEXT NOT NULL,
    "barkod" TEXT,
    "ad" TEXT NOT NULL,
    "aciklama" TEXT,
    "kategoriId" TEXT,
    "birimId" TEXT NOT NULL,
    "mevcutStok" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "minStok" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncellenme" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "urun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stok_hareketi" (
    "id" TEXT NOT NULL,
    "urunId" TEXT NOT NULL,
    "tur" "HareketTuru" NOT NULL,
    "miktar" DECIMAL(14,3) NOT NULL,
    "oncekiStok" DECIMAL(14,3) NOT NULL,
    "sonrakiStok" DECIMAL(14,3) NOT NULL,
    "aciklama" TEXT,
    "kullaniciId" TEXT NOT NULL,
    "teslimatId" TEXT,
    "tarih" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stok_hareketi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teslimat" (
    "id" TEXT NOT NULL,
    "musteriAdi" TEXT NOT NULL,
    "teslimTarihi" DATE NOT NULL,
    "durum" "TeslimatDurumu" NOT NULL DEFAULT 'PLANLANDI',
    "not" TEXT,
    "olusturanId" TEXT NOT NULL,
    "teslimEdilmeTarihi" TIMESTAMP(3),
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncellenme" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teslimat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teslimat_kalemi" (
    "id" TEXT NOT NULL,
    "teslimatId" TEXT NOT NULL,
    "urunId" TEXT NOT NULL,
    "miktar" DECIMAL(14,3) NOT NULL,

    CONSTRAINT "teslimat_kalemi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "kullanici_kullaniciAdi_key" ON "kullanici"("kullaniciAdi");

-- CreateIndex
CREATE INDEX "oturum_kullaniciId_idx" ON "oturum"("kullaniciId");

-- CreateIndex
CREATE UNIQUE INDEX "kategori_ad_key" ON "kategori"("ad");

-- CreateIndex
CREATE UNIQUE INDEX "birim_ad_key" ON "birim"("ad");

-- CreateIndex
CREATE UNIQUE INDEX "urun_urunNo_key" ON "urun"("urunNo");

-- CreateIndex
CREATE UNIQUE INDEX "urun_barkod_key" ON "urun"("barkod");

-- CreateIndex
CREATE INDEX "urun_ad_idx" ON "urun"("ad");

-- CreateIndex
CREATE INDEX "stok_hareketi_urunId_tarih_idx" ON "stok_hareketi"("urunId", "tarih");

-- CreateIndex
CREATE INDEX "stok_hareketi_kullaniciId_tarih_idx" ON "stok_hareketi"("kullaniciId", "tarih");

-- CreateIndex
CREATE INDEX "stok_hareketi_tarih_idx" ON "stok_hareketi"("tarih");

-- CreateIndex
CREATE INDEX "teslimat_teslimTarihi_durum_idx" ON "teslimat"("teslimTarihi", "durum");

-- CreateIndex
CREATE UNIQUE INDEX "teslimat_kalemi_teslimatId_urunId_key" ON "teslimat_kalemi"("teslimatId", "urunId");

-- AddForeignKey
ALTER TABLE "oturum" ADD CONSTRAINT "oturum_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "kullanici"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "urun" ADD CONSTRAINT "urun_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "kategori"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "urun" ADD CONSTRAINT "urun_birimId_fkey" FOREIGN KEY ("birimId") REFERENCES "birim"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stok_hareketi" ADD CONSTRAINT "stok_hareketi_urunId_fkey" FOREIGN KEY ("urunId") REFERENCES "urun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stok_hareketi" ADD CONSTRAINT "stok_hareketi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "kullanici"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stok_hareketi" ADD CONSTRAINT "stok_hareketi_teslimatId_fkey" FOREIGN KEY ("teslimatId") REFERENCES "teslimat"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teslimat" ADD CONSTRAINT "teslimat_olusturanId_fkey" FOREIGN KEY ("olusturanId") REFERENCES "kullanici"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teslimat_kalemi" ADD CONSTRAINT "teslimat_kalemi_teslimatId_fkey" FOREIGN KEY ("teslimatId") REFERENCES "teslimat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teslimat_kalemi" ADD CONSTRAINT "teslimat_kalemi_urunId_fkey" FOREIGN KEY ("urunId") REFERENCES "urun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
