-- CreateTable
CREATE TABLE "merchant_games" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "min_bet" DECIMAL(18,8) DEFAULT 0.01,
    "max_bet" DECIMAL(18,8) DEFAULT 10000,
    "bet_limits" JSONB,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "merchant_games_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "merchant_games_merchant_id_game_id_key" ON "merchant_games"("merchant_id", "game_id");

-- AddForeignKey
ALTER TABLE "merchant_games" ADD CONSTRAINT "merchant_games_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merchant_games" ADD CONSTRAINT "merchant_games_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
