import { createHash, randomBytes } from 'crypto';

const names = process.argv.slice(2);

if (names.length === 0) {
  console.error(
    'Usage: npx ts-node scripts/generate-api-keys.ts <name1> <name2> ...',
  );
  console.error(
    'Example: npx ts-node scripts/generate-api-keys.ts admin-default slack-bot',
  );
  process.exit(1);
}

console.log('=== Generated API Keys ===\n');
console.log('⚠️  Save the plaintext keys NOW — they cannot be recovered.\n');

const sqlValues: string[] = [];

for (const name of names) {
  const plaintext = randomBytes(32).toString('hex');
  const hash = createHash('sha256').update(plaintext).digest('hex');
  const escapedName = name.replace(/'/g, "''");

  console.log(`Name:      ${name}`);
  console.log(`Plaintext: ${plaintext}`);
  console.log(`Hash:      ${hash}`);
  console.log('');

  sqlValues.push(`  ('${escapedName}', '${hash}', true, now())`);
}

console.log('=== SQL for manual execution ===\n');
console.log(
  `INSERT INTO api_keys (name, key_hash, is_active, created_at) VALUES`,
);
console.log(sqlValues.join(',\n') + ';');
