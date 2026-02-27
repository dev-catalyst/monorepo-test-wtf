-- AlterTable
ALTER TABLE "game_rounds" ADD COLUMN "event_type" TEXT;
ALTER TABLE "game_rounds" ADD COLUMN "risk_level" TEXT;

-- CreateIndex
CREATE INDEX "idx_game_round_event_type_risk_level" ON "game_rounds"("event_type", "risk_level");
