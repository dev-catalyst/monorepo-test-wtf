/*
  Warnings:

  - You are about to drop the column `session_id` on the `game_sessions` table. All the data in the column will be lost.
  - Added the required column `external_session_id` to the `game_sessions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `external_transaction_id` to the `transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."game_sessions" DROP COLUMN "session_id",
ADD COLUMN     "external_session_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."transactions" ADD COLUMN     "external_transaction_id" TEXT NOT NULL;
