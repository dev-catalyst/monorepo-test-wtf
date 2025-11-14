-- Insert initial jackpot pools for different merchants and games

INSERT INTO "jackpot_pools" (
    "id",
    "merchant_id", 
    "game_id",
    "balance",
    "reserved_value",
    "max_value",
    "seed_multiplier",
    "is_active",
    "created_at",
    "updated_at"
) VALUES 
-- WTC Game jackpot
('jp_wtc_demo', '01f4d2b4-6d6e-4c3a-8b1e-1234567890ab', '0199044e-f4b4-7732-96c5-e7ecb6fa011b', 0.00, 0.00, 1000.00, 0.10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
-- STG Game jackpot  
('jp_stg_demo', '01f4d2b4-6d6e-4c3a-8b1e-1234567890ab', '019a2caf-1111-7e5f-9180-3b011ffa2678', 0.00, 0.00, 1000.00, 0.10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

COMMENT ON TABLE "jackpot_pools" IS 'Jackpot pools for different merchants and games with initial seed values';