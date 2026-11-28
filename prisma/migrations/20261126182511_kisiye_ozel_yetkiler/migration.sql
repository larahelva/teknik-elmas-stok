-- AlterEnum
ALTER TYPE "DenetimIslemi" ADD VALUE 'KULLANICI_YETKI';

-- AlterTable
ALTER TABLE "kullanici" ADD COLUMN     "ozelIzinler" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "ozelIzinlerAktif" BOOLEAN NOT NULL DEFAULT false;
