-- ============================================================
-- EXTENSIONS SETUP
-- ============================================================
CREATE SCHEMA IF NOT EXISTS partman;
CREATE EXTENSION IF NOT EXISTS pg_partman SCHEMA partman;
DO $$ BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available in this database, skipping';
END $$;

-- ============================================================
-- TABLE: game_rounds
-- Partition by created_at (monthly)
-- FK: seed_id → game_seeds(id)
-- ============================================================

ALTER TABLE "game_rounds" RENAME TO "game_rounds_old";
ALTER TABLE "game_rounds_old" RENAME CONSTRAINT "game_rounds_pkey" TO "game_rounds_old_pkey";

CREATE TABLE "game_rounds" (LIKE "game_rounds_old" INCLUDING DEFAULTS INCLUDING GENERATED)
    PARTITION BY RANGE ("created_at");
ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_pkey" PRIMARY KEY ("id", "created_at");

-- Register with pg_partman (creates monthly partitions + default partition)
SELECT partman.create_parent(
    p_parent_table := 'public.game_rounds',
    p_control := 'created_at',
    p_interval := '1 month',
    p_premake := 3,
    p_start_partition := date_trunc('month', now())::text
);

INSERT INTO "game_rounds" SELECT * FROM "game_rounds_old";
DROP TABLE "game_rounds_old" CASCADE;

CREATE INDEX "idx_game_round_id" ON "game_rounds"("id");
CREATE INDEX "idx_game_round_game_id_merchant_id_player_id_session_id"
    ON "game_rounds"("game_id", "merchant_id", "player_id", "session_id");
CREATE INDEX "idx_game_round_seed_id" ON "game_rounds"("seed_id");
CREATE INDEX "idx_game_round_event_type_risk_level" ON "game_rounds"("event_type", "risk_level");
CREATE INDEX "idx_game_rounds_completed_time"
    ON "game_rounds" ("created_at") INCLUDE ("event_type", "risk_level", "bet_amount", "win_amount")
    WHERE status = 'COMPLETED';

ALTER TABLE "game_rounds" ADD CONSTRAINT "game_rounds_seed_id_fkey"
    FOREIGN KEY ("seed_id") REFERENCES "game_seeds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE partman.part_config
SET retention = '12 months',
    retention_keep_table = false
WHERE parent_table = 'public.game_rounds';

-- ============================================================
-- CRON: Schedule pg_partman maintenance
-- ============================================================
DO $$ BEGIN
    PERFORM cron.schedule(
        'partman-maintenance-gateway',
        '40 3 * * *',
        'SELECT partman.run_maintenance(p_analyze := true)'
    );
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available, skipping maintenance schedule';
END $$;
