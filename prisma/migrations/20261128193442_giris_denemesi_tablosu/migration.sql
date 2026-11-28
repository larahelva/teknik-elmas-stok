-- CreateTable
CREATE TABLE "giris_denemesi" (
    "anahtar" TEXT NOT NULL,
    "hatalar" TIMESTAMP(3)[] DEFAULT ARRAY[]::TIMESTAMP(3)[],
    "kilitBitis" TIMESTAMP(3),
    "guncelleme" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "giris_denemesi_pkey" PRIMARY KEY ("anahtar")
);

-- CreateIndex
CREATE INDEX "giris_denemesi_guncelleme_idx" ON "giris_denemesi"("guncelleme");
