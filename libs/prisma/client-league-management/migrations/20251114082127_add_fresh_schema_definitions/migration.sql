
ALTER TABLE "live_league_rounds" DROP COLUMN "selected_option_id",
ADD COLUMN     "bet_id" TEXT NOT NULL;
