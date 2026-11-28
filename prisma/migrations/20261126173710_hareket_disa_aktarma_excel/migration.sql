-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DenetimIslemi" ADD VALUE 'DISA_AKTARMA';
ALTER TYPE "DenetimIslemi" ADD VALUE 'EXCEL_ANAHTARI_OLUSTURMA';
ALTER TYPE "DenetimIslemi" ADD VALUE 'EXCEL_ANAHTARI_IPTAL';
ALTER TYPE "DenetimIslemi" ADD VALUE 'EXCEL_BAGLANTI_REDDEDILDI';

-- CreateTable
CREATE TABLE "excel_anahtari" (
    "id" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "anahtarOzet" TEXT NOT NULL,
    "olusturanId" TEXT NOT NULL,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sonKullanim" TIMESTAMP(3),
    "iptalTarihi" TIMESTAMP(3),

    CONSTRAINT "excel_anahtari_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "excel_anahtari_anahtarOzet_key" ON "excel_anahtari"("anahtarOzet");

-- AddForeignKey
ALTER TABLE "excel_anahtari" ADD CONSTRAINT "excel_anahtari_olusturanId_fkey" FOREIGN KEY ("olusturanId") REFERENCES "kullanici"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
