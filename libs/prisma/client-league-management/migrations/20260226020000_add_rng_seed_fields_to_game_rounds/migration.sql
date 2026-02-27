-- AlterTable
ALTER TABLE "game_rounds" ADD COLUMN "seed_id" TEXT;
ALTER TABLE "game_rounds" ADD COLUMN "server_seed" VARCHAR(64);
ALTER TABLE "game_rounds" ADD COLUMN "server_seed_hash" VARCHAR(64);
ALTER TABLE "game_rounds" ADD COLUMN "client_seed" VARCHAR(64);
ALTER TABLE "game_rounds" ADD COLUMN "nonce" INTEGER;
ALTER TABLE "game_rounds" ADD COLUMN "result_hash" VARCHAR(64);
