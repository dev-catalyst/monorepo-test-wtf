/*
  Warnings:

  - Added the required column `merchant_id` to the `game_sessions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."game_sessions"
    ADD COLUMN "merchant_id" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "public"."merchants"
(
    "id"           TEXT         NOT NULL,
    "name"         TEXT         NOT NULL,
    "currencies"   TEXT[]       NOT NULL,
    "merchant_key" TEXT         NOT NULL,
    "merchant_url" TEXT         NOT NULL,
    "created_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"   TIMESTAMP(3) NOT NULL,

    CONSTRAINT "merchants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "merchants_name_key" ON "public"."merchants" ("name");

-- CreateIndex
CREATE INDEX "idx_merchant_id" ON "public"."merchants" ("id");

-- CreateIndex
CREATE INDEX "idx_merchant_name" ON "public"."merchants" ("name");

-- AddForeignKey
ALTER TABLE "public"."game_sessions"
    ADD CONSTRAINT "game_sessions_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Insert
INSERT INTO "public"."merchants" ("id", "name", "currencies", "merchant_key", "merchant_url", "created_at",
                                  "updated_at")
VALUES ('01f4d2b4-6d6e-4c3a-8b1e-1234567890ab', 'Demo Merchant', '{"USDC","USD"}', 'demo_merchant_key',
        'https://demo.merchant.com',
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);