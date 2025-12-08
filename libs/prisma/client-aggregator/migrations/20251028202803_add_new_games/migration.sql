-- Update Game. What The Cluck
UPDATE "public"."games"
SET "name" = 'What The Cluck',
    "type" = 'TYPE0'
WHERE "id" = '0199044e-f4b4-7732-96c5-e7ecb6fa011b';

-- Add Split the G
INSERT INTO "public"."games" ("id", "created_at", "currencies", "image", "name", "type", "updated_at")
VALUES ('019a2caf-1111-7e5f-9180-3b011ffa2678', CURRENT_TIMESTAMP, '{"USDC","USD"}', 'https://example.com/game2.png',
        'Split The G', 'TYPE0',
        CURRENT_TIMESTAMP);

INSERT INTO "public"."games" ("id", "created_at", "currencies", "image", "name", "type", "updated_at")
VALUES ('019a35f9-02cd-77a5-a8a5-99b8b56e79f5', CURRENT_TIMESTAMP, '{"USDC","USD"}', 'https://example.com/game3.png',
        'Vroom To Survive', 'TYPE0',
        CURRENT_TIMESTAMP);