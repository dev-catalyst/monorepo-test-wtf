-- CreateTable
CREATE TABLE "prize_pools"
(
    "id"          TEXT            NOT NULL,
    "merchant_id" TEXT            NOT NULL,
    "game_id"     TEXT            NOT NULL,
    "balance"     DECIMAL(65, 30) NOT NULL DEFAULT 0,
    "is_active"   BOOLEAN         NOT NULL DEFAULT TRUE,
    "created_at"  TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"  TIMESTAMP(3)    NOT NULL,

    CONSTRAINT "prize_pools_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_prize_pool_merchant_game_id" ON "prize_pools" ("merchant_id", "game_id");
