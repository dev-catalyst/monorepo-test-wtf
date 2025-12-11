-- Migration to add Elantil WTF merchant
INSERT INTO merchants (id, name, currencies, secret_key, webhook_url, created_at, updated_at)
VALUES ('019a96fe-a8d1-75c4-8291-8ec1419596a5',
        'Elantil WTF',
        '{USD}',
        '9726b72a3739814804b116536111ef62',
        'https://integrations.central-dev.super-pam.com/wtf-games/v1/f10ce08d-ef0a-572f-a747-9e781b72a53b',
        NOW(),
        NOW());-- This is an empty migration.