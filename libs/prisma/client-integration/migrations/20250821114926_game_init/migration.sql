/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `games` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `image` to the `games` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `games` table without a default value. This is not possible if the table is not empty.
  - Added the required column `provider` to the `games` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `games` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updated_at` to the `games` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."games"
    ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "currencies" TEXT[],
    ADD COLUMN "image"      TEXT         NOT NULL,
    ADD COLUMN "name"       TEXT         NOT NULL,
    ADD COLUMN "type"       TEXT         NOT NULL,
    ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "games_name_key" ON "public"."games" ("name");

-- CreateIndex
CREATE INDEX "idx_game_id" ON "public"."games"("id");

-- CreateIndex
CREATE INDEX "idx_game_name" ON "public"."games" ("name");

-- Insert
INSERT INTO "public"."games" ("id", "created_at", "currencies", "image", "name", "type", "updated_at")
VALUES ('0199044e-f4b4-7732-96c5-e7ecb6fa011b', CURRENT_TIMESTAMP, '{"USDC","USD"}', 'https://example.com/game1.png', 'Game One', 'DEMO',
        CURRENT_TIMESTAMP);
