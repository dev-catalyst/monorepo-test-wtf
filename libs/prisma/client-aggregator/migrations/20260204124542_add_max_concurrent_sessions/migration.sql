-- Add max_concurrent_sessions field to merchants table
ALTER TABLE "merchants" ADD COLUMN "max_concurrent_sessions" INTEGER NOT NULL DEFAULT 3;
