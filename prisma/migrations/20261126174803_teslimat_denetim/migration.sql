-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DenetimIslemi" ADD VALUE 'TESLIMAT_EKLEME';
ALTER TYPE "DenetimIslemi" ADD VALUE 'TESLIMAT_GUNCELLEME';
ALTER TYPE "DenetimIslemi" ADD VALUE 'TESLIMAT_DURUM';
ALTER TYPE "DenetimIslemi" ADD VALUE 'TESLIMAT_TESLIM_EDILDI';
ALTER TYPE "DenetimIslemi" ADD VALUE 'TESLIMAT_SILME';
