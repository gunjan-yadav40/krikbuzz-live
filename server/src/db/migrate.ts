import fs from 'node:fs';
import path from 'node:path';
import { pool } from './pool';

async function main(): Promise<void> {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  await pool.query(
    `INSERT INTO matches (id, title) VALUES ('demo','India vs Australia — Demo')
     ON CONFLICT (id) DO NOTHING`
  );
  console.log('✅ Migration complete');
  await pool.end();
}

main().catch((e) => {
  console.error('Migration failed:', e);
  process.exit(1);
});
