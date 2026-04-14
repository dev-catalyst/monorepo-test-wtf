/*
  Warnings:

  - You are about to drop the `RaffleTicket` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "RaffleTicket";

-- CreateTable
CREATE TABLE "raffle_tickets" (
    "id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "race_id" TEXT NOT NULL,
    "tickets" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "raffle_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "raffle_tickets_transaction_id_key" ON "raffle_tickets"("transaction_id");

-- CreateIndex
CREATE INDEX "raffle_tickets_player_id_idx" ON "raffle_tickets"("player_id");

-- CreateIndex
CREATE INDEX "raffle_tickets_race_id_idx" ON "raffle_tickets"("race_id");

-- CreateIndex
CREATE INDEX "raffle_tickets_transaction_id_idx" ON "raffle_tickets"("transaction_id");
