-- AlterTable
ALTER TABLE "games" ADD COLUMN     "is_encrypted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "games" ADD COLUMN     "url" TEXT;
