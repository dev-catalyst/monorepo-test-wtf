-- Insert initial prize pools for different merchants and games

-- Example merchant IDs and game IDs (replace with actual values)
-- These are sample values - adjust according to your actual merchants and games

INSERT INTO "prize_pools" (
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
-- WTC Game prize pools
('pp_wtc_demo', '01f4d2b4-6d6e-4c3a-8b1e-1234567890ab', '0199044e-f4b4-7732-96c5-e7ecb6fa011b', 0.00, 0.00, 1000.00, 0.1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- STG Game prize pools  
('pp_stg_demo', '01f4d2b4-6d6e-4c3a-8b1e-1234567890ab', '019a2caf-1111-7e5f-9180-3b011ffa2678', 0.00, 0.00, 1000.00, 0.1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

COMMENT ON TABLE "prize_pools" IS 'Prize pools for different merchants and games with initial seed values for game rewards';