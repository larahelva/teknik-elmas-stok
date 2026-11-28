-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DenetimIslemi" ADD VALUE 'IKI_ADIM_ACMA';
ALTER TYPE "DenetimIslemi" ADD VALUE 'IKI_ADIM_KAPATMA';
ALTER TYPE "DenetimIslemi" ADD VALUE 'IKI_ADIM_SIFIRLAMA';
ALTER TYPE "DenetimIslemi" ADD VALUE 'IKI_ADIM_BASARISIZ';
ALTER TYPE "DenetimIslemi" ADD VALUE 'KURTARMA_KODU_KULLANIMI';

-- AlterTable
ALTER TABLE "kullanici" ADD COLUMN     "ikiAdimAktif" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ikiAdimSir" TEXT,
ADD COLUMN     "ikiAdimSonAdim" INTEGER,
ADD COLUMN     "kurtarmaKodlari" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "oturum" ADD COLUMN     "ikiAdimBekliyor" BOOLEAN NOT NULL DEFAULT false;
