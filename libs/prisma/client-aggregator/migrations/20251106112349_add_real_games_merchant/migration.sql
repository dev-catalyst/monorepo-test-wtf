-- Add Real Games Merchant for E2E Testing
INSERT INTO "public"."merchants" ("id", "name", "currencies", "secret_key", "webhook_url", "created_at", "updated_at")
VALUES ('01f4d2b4-6d6e-4c3a-8b1e-abcdef123456', 'E2E Merchant', '{"USDC","USD"}', 'real_games_merchant_key_e2e', 'http://localhost:3001/webhook', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);