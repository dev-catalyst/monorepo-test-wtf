-- CreateTable
CREATE TABLE "live_league_rounds" (
    "id" TEXT NOT NULL,
    "game_round_id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "bet_amount" DECIMAL(65,30) NOT NULL,
    "race_id" TEXT NOT NULL,
    "selected_option_id" INTEGER NOT NULL,
    "game_slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "live_league_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_live_league_round_id" ON "live_league_rounds"("id");

-- CreateIndex
CREATE INDEX "idx_live_league_round_merchant_game_player_id" ON "live_league_rounds"("merchant_id", "game_id", "player_id");
