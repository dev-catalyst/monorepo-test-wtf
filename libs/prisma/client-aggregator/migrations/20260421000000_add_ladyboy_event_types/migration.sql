-- Set event_types for the Ladyboy game so the auth response includes multiplier tables.
UPDATE "games" SET "event_types" = ARRAY['LADYBOY_PLAY'] WHERE "name" = 'Ladyboy';
