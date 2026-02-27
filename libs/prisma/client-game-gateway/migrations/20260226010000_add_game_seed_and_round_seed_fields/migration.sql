-- CreateTable
CREATE TABLE "game_seeds" (
    "id" TEXT NOT NULL,
    "player_id" VARCHAR(64) NOT NULL,
    "merchant_id" VARCHAR(64),
    "server_seed" VARCHAR(64) NOT NULL,
    "server_seed_hash" VARCHAR(64) NOT NULL,
    "client_seed" VARCHAR(64) NOT NULL,
    "nonce" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "revealed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_seeds_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "game_rounds" ADD COLUMN "seed_id" TEXT;
ALTER TABLE "game_rounds" ADD COLUMN "seed_nonce" INTEGER;
ALTER TABLE "game_rounds" ADD COLUMN "result_hash" TEXT;

-- CreateIndex
CREATE INDEX "idx_game_seed_player_active" ON "game_seeds"("player_id", "is_active");

-- CreateIndex
CREATE INDEX "idx_game_seed_player_merchant" ON "game_seeds"("player_id", "merchant_id");

-- CreateIndex
CREATE INDEX "idx_game_round_seed_id" ON "game_rounds"("seed_id");

-- AddForeignKey
ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_seed_id_fkey" FOREIGN KEY ("seed_id") REFERENCES "game_seeds"("id") ON DELETE SET NULL ON UPDATE CASCADE;
