import { Pool } from 'pg';
import { env } from '../config/env';

export const pool = new Pool({ connectionString: env.DATABASE_URL });

export async function initDb(): Promise<void> {
  await pool.query(
    `INSERT INTO matches (id, title) VALUES ('demo','India vs Australia — Demo')
     ON CONFLICT (id) DO NOTHING`
  );
}
