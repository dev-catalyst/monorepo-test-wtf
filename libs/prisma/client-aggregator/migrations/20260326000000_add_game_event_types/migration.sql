-- AlterTable
ALTER TABLE "games" ADD COLUMN "event_types" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Backfill: assign event types to existing games based on their math model mapping.
-- Royal Flush uses FLUSH_EVENT, Plinko-based games use PLINKO_DROP.
-- Update the WHERE clauses below to match your actual game IDs or names.
UPDATE "games" SET "event_types" = ARRAY['FLUSH_EVENT'] WHERE "name" = 'Royal Flush';
UPDATE "games" SET "event_types" = ARRAY['PLINKO_DROP'] WHERE "name" = 'Split The G';
