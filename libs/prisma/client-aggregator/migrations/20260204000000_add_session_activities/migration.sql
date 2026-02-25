-- CreateTable
CREATE TABLE "game_session_activities" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "activity" VARCHAR(50) NOT NULL,
    "details" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_session_activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_game_session_activity_session_id" ON "game_session_activities"("session_id");

-- CreateIndex
CREATE INDEX "idx_game_session_activity_created_at" ON "game_session_activities"("created_at");

-- CreateIndex
CREATE INDEX "idx_game_session_activity_activity" ON "game_session_activities"("activity");

-- AddForeignKey
ALTER TABLE "game_session_activities" ADD CONSTRAINT "game_session_activities_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
