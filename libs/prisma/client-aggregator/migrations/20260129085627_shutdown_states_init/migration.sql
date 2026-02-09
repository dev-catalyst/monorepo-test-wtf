-- CreateTable
CREATE TABLE "ShutdownStates" (
    "id" TEXT NOT NULL,
    "level" VARCHAR(30) NOT NULL,
    "game_id" UUID,
    "merchant_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "reason" VARCHAR(500) NOT NULL,
    "initiated_by" VARCHAR(255) NOT NULL,
    "initiated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lifted_at" TIMESTAMP(3),
    "lifted_by" VARCHAR(255),
    "metadata" JSONB,

    CONSTRAINT "shutdown_states_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShutdownStates_is_active_idx" ON "ShutdownStates"("is_active");

-- CreateIndex
CREATE INDEX "ShutdownStates_game_id_idx" ON "ShutdownStates"("game_id");

-- CreateIndex
CREATE INDEX "ShutdownStates_merchant_id_idx" ON "ShutdownStates"("merchant_id");

-- CreateIndex
CREATE INDEX "ShutdownStates_level_idx" ON "ShutdownStates"("level");

-- CreateIndex
CREATE UNIQUE INDEX "ShutdownStates_level_game_id_merchant_id_key" ON "ShutdownStates"("level", "game_id", "merchant_id");