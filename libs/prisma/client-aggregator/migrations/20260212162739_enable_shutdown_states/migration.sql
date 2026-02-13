-- CreateTable
CREATE TABLE "shutdowns" (
    "id" TEXT NOT NULL,
    "level" VARCHAR(30) NOT NULL,
    "game_id" UUID,
    "merchant_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "reason" VARCHAR(500) NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shutdowns_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shutdowns_is_active_idx" ON "shutdowns"("is_active");

-- CreateIndex
CREATE INDEX "shutdowns_game_id_idx" ON "shutdowns"("game_id");

-- CreateIndex
CREATE INDEX "shutdowns_merchant_id_idx" ON "shutdowns"("merchant_id");

-- CreateIndex
CREATE INDEX "shutdowns_level_idx" ON "shutdowns"("level");

-- CreateIndex
CREATE UNIQUE INDEX "shutdowns_level_game_id_merchant_id_is_active_key" ON "shutdowns"("level", "game_id", "merchant_id", "is_active");
