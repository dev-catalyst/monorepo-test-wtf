-- CreateTable
CREATE TABLE "game_rounds" (
    "id" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "bet_amount" DECIMAL(65,30) NOT NULL,
    "win_amount" DECIMAL(65,30) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_game_round_id" ON "game_rounds"("id");

-- CreateIndex
CREATE INDEX "idx_game_round_game_id_merchant_id_player_id_session_id" ON "game_rounds"("game_id", "merchant_id", "player_id", "session_id");
