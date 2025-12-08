-- Add common id for Live Leagues
INSERT INTO "public"."games" ("id", "created_at", "currencies", "image", "name", "type", "updated_at")
VALUES ('019a5867-fb58-7b6f-b0b1-a14718db3085', CURRENT_TIMESTAMP, '{"USDC","USD"}', 'https://example.com/wtf-leagues.png',
        'WTF Leagues', 'LIVE',
        CURRENT_TIMESTAMP);