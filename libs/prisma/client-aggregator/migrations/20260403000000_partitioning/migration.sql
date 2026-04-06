-- ============================================================
-- EXTENSIONS SETUP
-- pg_partman: required for partition management
-- pg_cron: optional, only works on the database set in cron.database_name
--          (on AWS RDS each DB has its own instance; in Docker they share one)
-- ============================================================
CREATE SCHEMA IF NOT EXISTS partman;
CREATE EXTENSION IF NOT EXISTS pg_partman SCHEMA partman;
DO $$ BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available in this database, skipping';
END $$;

-- ============================================================
-- TABLE 1: transactions
-- Partition by created_at (monthly)
-- FKs: game_id → games(id), session_id → game_sessions(id)
-- ============================================================

-- 1a. Rename old table and its PK constraint
ALTER TABLE "transactions" RENAME TO "transactions_old";
ALTER TABLE "transactions_old" RENAME CONSTRAINT "transactions_pkey" TO "transactions_old_pkey";

-- 1b. Create partitioned table using LIKE to copy exact column definitions
CREATE TABLE "transactions" (LIKE "transactions_old" INCLUDING DEFAULTS INCLUDING GENERATED)
    PARTITION BY RANGE ("created_at");
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_pkey" PRIMARY KEY ("id", "created_at");

-- 1c. Register with pg_partman (creates monthly partitions + default partition)
SELECT partman.create_parent(
    p_parent_table := 'public.transactions',
    p_control := 'created_at',
    p_interval := '1 month',
    p_premake := 3,
    p_start_partition := date_trunc('month', now())::text
);

-- 1d. Copy data from old table (PG routes rows to matching partitions, rest to default)
INSERT INTO "transactions" SELECT * FROM "transactions_old";

-- 1e. Drop old table (CASCADE drops old FKs and indexes)
DROP TABLE "transactions_old" CASCADE;

-- 1f. Recreate indexes on partitioned table
CREATE INDEX "idx_transaction_game_id" ON "transactions"("game_id");
CREATE INDEX "idx_transaction_session_id" ON "transactions"("session_id");
CREATE INDEX "idx_transaction_player_id" ON "transactions"("player_id");
CREATE INDEX "idx_transaction_round_id" ON "transactions"("round_id");
CREATE INDEX "idx_transaction_created_at" ON "transactions"("created_at");

-- 1g. Recreate foreign keys
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_game_id_fkey"
    FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 1h. Configure retention: drop partitions older than 24 months
UPDATE partman.part_config
SET retention = '24 months',
    retention_keep_table = false
WHERE parent_table = 'public.transactions';

-- ============================================================
-- TABLE 2: audit_logs
-- Partition by timestamp (monthly)
-- No FKs
-- ============================================================

ALTER TABLE "audit_logs" RENAME TO "audit_logs_old";
ALTER TABLE "audit_logs_old" RENAME CONSTRAINT "audit_logs_pkey" TO "audit_logs_old_pkey";

CREATE TABLE "audit_logs" (LIKE "audit_logs_old" INCLUDING DEFAULTS INCLUDING GENERATED)
    PARTITION BY RANGE ("timestamp");
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id", "timestamp");

SELECT partman.create_parent(
    p_parent_table := 'public.audit_logs',
    p_control := 'timestamp',
    p_interval := '1 month',
    p_premake := 3,
    p_start_partition := date_trunc('month', now())::text
);

INSERT INTO "audit_logs" SELECT * FROM "audit_logs_old";
DROP TABLE "audit_logs_old" CASCADE;

CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");
CREATE INDEX "audit_logs_service_idx" ON "audit_logs"("service");
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");
CREATE INDEX "audit_logs_resource_type_resource_id_idx" ON "audit_logs"("resource_type", "resource_id");
CREATE INDEX "audit_logs_merchant_id_idx" ON "audit_logs"("merchant_id");
CREATE INDEX "audit_logs_session_id_idx" ON "audit_logs"("session_id");
CREATE INDEX "audit_logs_request_id_idx" ON "audit_logs"("request_id");

UPDATE partman.part_config
SET retention = '12 months',
    retention_keep_table = false
WHERE parent_table = 'public.audit_logs';

-- ============================================================
-- TABLE 3: game_session_activities
-- Partition by created_at (monthly)
-- FK: session_id → game_sessions(id)
-- ============================================================

ALTER TABLE "game_session_activities" RENAME TO "game_session_activities_old";
ALTER TABLE "game_session_activities_old" RENAME CONSTRAINT "game_session_activities_pkey" TO "game_session_activities_old_pkey";

CREATE TABLE "game_session_activities" (LIKE "game_session_activities_old" INCLUDING DEFAULTS INCLUDING GENERATED)
    PARTITION BY RANGE ("created_at");
ALTER TABLE "game_session_activities" ADD CONSTRAINT "game_session_activities_pkey" PRIMARY KEY ("id", "created_at");

SELECT partman.create_parent(
    p_parent_table := 'public.game_session_activities',
    p_control := 'created_at',
    p_interval := '1 month',
    p_premake := 3,
    p_start_partition := date_trunc('month', now())::text
);

INSERT INTO "game_session_activities" SELECT * FROM "game_session_activities_old";
DROP TABLE "game_session_activities_old" CASCADE;

CREATE INDEX "idx_game_session_activity_session_id" ON "game_session_activities"("session_id");
CREATE INDEX "idx_game_session_activity_created_at" ON "game_session_activities"("created_at");
CREATE INDEX "idx_game_session_activity_activity" ON "game_session_activities"("activity");

ALTER TABLE "game_session_activities" ADD CONSTRAINT "game_session_activities_session_id_fkey"
    FOREIGN KEY ("session_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

UPDATE partman.part_config
SET retention = '6 months',
    retention_keep_table = false
WHERE parent_table = 'public.game_session_activities';

-- ============================================================
-- CRON: Schedule pg_partman maintenance
-- Runs daily at 03:30 UTC (after 01:00-03:00 backup window)
-- Wrapped in DO block: pg_cron may not be available (e.g. Docker/CI)
-- ============================================================
DO $$ BEGIN
    PERFORM cron.schedule(
        'partman-maintenance-aggregator',
        '30 3 * * *',
        'SELECT partman.run_maintenance(p_analyze := true)'
    );
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron not available, skipping maintenance schedule';
END $$;
