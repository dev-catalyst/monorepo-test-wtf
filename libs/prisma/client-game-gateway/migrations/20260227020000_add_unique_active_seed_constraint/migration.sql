-- CreateIndex
CREATE UNIQUE INDEX "uq_game_seed_player_merchant_active"
ON "game_seeds" ("player_id", "merchant_id")
WHERE "is_active" = true;
