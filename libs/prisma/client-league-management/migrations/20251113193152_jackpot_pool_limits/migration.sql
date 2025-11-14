-- AlterTable
ALTER TABLE "jackpot_pools" ADD COLUMN     "max_value" DECIMAL(18,2) NOT NULL DEFAULT 1000,
ADD COLUMN     "reserved_value" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "seed_multiplier" DECIMAL(18,2) NOT NULL DEFAULT 0.1;
