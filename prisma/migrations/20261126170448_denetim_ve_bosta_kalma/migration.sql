-- CreateEnum
CREATE TYPE "DenetimIslemi" AS ENUM ('GIRIS_BASARILI', 'GIRIS_BASARISIZ', 'GIRIS_ENGELLENDI', 'CIKIS', 'OTURUM_ZAMAN_ASIMI', 'YETKISIZ_ERISIM', 'SIFRE_DEGISTIRME', 'KULLANICI_EKLEME', 'KULLANICI_GUNCELLEME', 'KULLANICI_AKTIFLIK', 'SIFRE_SIFIRLAMA', 'URUN_EKLEME', 'URUN_GUNCELLEME', 'URUN_AKTIFLIK', 'URUN_SILME', 'KATEGORI_KAYDETME', 'KATEGORI_SILME', 'BIRIM_KAYDETME', 'BIRIM_SILME');

-- AlterTable
ALTER TABLE "oturum" ADD COLUMN     "sonErisim" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "denetim_kaydi" (
    "id" TEXT NOT NULL,
    "tarih" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "islem" "DenetimIslemi" NOT NULL,
    "kullaniciId" TEXT,
    "kullaniciAdi" TEXT,
    "hedef" TEXT,
    "ayrinti" JSONB,
    "ip" TEXT,

    CONSTRAINT "denetim_kaydi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "denetim_kaydi_tarih_idx" ON "denetim_kaydi"("tarih");

-- CreateIndex
CREATE INDEX "denetim_kaydi_kullaniciId_tarih_idx" ON "denetim_kaydi"("kullaniciId", "tarih");

-- CreateIndex
CREATE INDEX "denetim_kaydi_islem_tarih_idx" ON "denetim_kaydi"("islem", "tarih");

-- AddForeignKey
ALTER TABLE "denetim_kaydi" ADD CONSTRAINT "denetim_kaydi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "kullanici"("id") ON DELETE SET NULL ON UPDATE CASCADE;
