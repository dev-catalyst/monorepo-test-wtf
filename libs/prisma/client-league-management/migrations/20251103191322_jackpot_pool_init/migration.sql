-- CreateTable
CREATE TABLE "jackpot_pools"
(
    "id"          TEXT            NOT NULL,
    "merchant_id" TEXT            NOT NULL,
    "game_id"     TEXT            NOT NULL,
    "balance"     DECIMAL(65, 30) NOT NULL DEFAULT 0,
    "is_active"   BOOLEAN         NOT NULL DEFAULT TRUE,
    "created_at"  TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"  TIMESTAMP(3)    NOT NULL,

    CONSTRAINT "jackpot_pools_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_jackpot_pool_merchant_game" ON "jackpot_pools" ("merchant_id", "game_id");
