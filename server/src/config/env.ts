import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  REDIS_CHANNEL_PREFIX: z.string().default('krikbuzz'),
  JWT_SECRET: z.string().min(16),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  LLM_API_KEY: z.string().default(''),
  LLM_PROVIDER: z.enum(['groq', 'gemini', 'none']).default('none'),
  LLM_MODEL: z.string().default('llama-3.1-8b-instant'),
  INSTANCE_ID: z.string().default('instance-1'),
  ADMIN_EMAIL: z.string().email().default('admin@krikbuzz.dev'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = parsed.data;
export type Env = typeof env;