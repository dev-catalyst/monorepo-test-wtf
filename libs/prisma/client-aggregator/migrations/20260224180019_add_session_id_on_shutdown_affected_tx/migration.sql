/*
  Warnings:

  - Added the required column `session_id` to the `shutdown_affected_transactions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "shutdown_affected_transactions" ADD COLUMN     "session_id" UUID NOT NULL;
