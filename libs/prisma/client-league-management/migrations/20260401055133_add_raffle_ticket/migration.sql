-- CreateTable
CREATE TABLE "RaffleTicket" (
    "id" TEXT NOT NULL,
    "player_id" TEXT NOT NULL,
    "race_id" TEXT NOT NULL,
    "tickets" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RaffleTicket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RaffleTicket_player_id_idx" ON "RaffleTicket"("player_id");

-- CreateIndex
CREATE INDEX "RaffleTicket_race_id_idx" ON "RaffleTicket"("race_id");

-- CreateIndex
CREATE UNIQUE INDEX "RaffleTicket_transaction_id_key" ON "RaffleTicket"("transaction_id");

-- CreateIndex
CREATE INDEX "RaffleTicket_transaction_id_idx" ON "RaffleTicket"("transaction_id");
