-- CreateTable
CREATE TABLE "public"."transactions" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "bet_transaction_id" TEXT,
    "currency" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "is_round_closed" BOOLEAN NOT NULL DEFAULT false,
    "player_id" TEXT NOT NULL,
    "round_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "external_session_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_transaction_game_id" ON "public"."transactions"("game_id");

-- CreateIndex
CREATE INDEX "idx_transaction_session_id" ON "public"."transactions"("session_id");

-- CreateIndex
CREATE INDEX "idx_transaction_player_id" ON "public"."transactions"("player_id");

-- AddForeignKey
ALTER TABLE "public"."transactions" ADD CONSTRAINT "transactions_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."transactions" ADD CONSTRAINT "transactions_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."game_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
