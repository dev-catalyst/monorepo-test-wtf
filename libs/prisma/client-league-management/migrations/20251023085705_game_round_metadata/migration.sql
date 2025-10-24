/*
  Warnings:

  - Added the required column `rng_meta` to the `game_rounds` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "game_rounds"
    ADD COLUMN "result_meta" JSONB,
    ADD COLUMN "rng_meta"    JSONB;
