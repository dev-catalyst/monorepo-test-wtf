-- CreateTable
CREATE TABLE "game_rounds" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "bet_amount" DECIMAL(65,30) NOT NULL,
    "win_amount" DECIMAL(65,30) NOT NULL,
    "prize_pool_seed" DECIMAL(65,30) NOT NULL,
    "jackpot_pool_seed" DECIMAL(65,30) NOT NULL,
    "jackpot_amount" DECIMAL(65,30) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_game_round_id" ON "game_rounds"("id");

-- CreateIndex
CREATE INDEX "idx_game_round_merchant_game_player_id" ON "game_rounds"("merchant_id", "game_id", "player_id");
