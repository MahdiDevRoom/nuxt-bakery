
import { z } from 'zod';
import register from './register.schema.js';

export default z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  CLIENT_ORIGIN: z
    .url({ error: 'Invalid client origin URL' }),

  PORT: z.coerce
    .number()
    .int()
    .positive()
    .default(4000),

  DATABASE_PATH: z
    .string()
    .min(1)
    .default('./database/bakery.db'),

  OWNER_USERNAME: register.shape.username,
  OWNER_EMAIL: register.shape.email,
  OWNER_PASSWORD: register.shape.password,

  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET must be at least 32 characters'),

  GOOGLE_APP_PASSWORD: z
    .string()
    .min(1, 'GOOGLE_APP_PASSWORD is required'),

  GOOGLE_EMAIL: z
    .email({ error: 'Invalid email address' })
    .trim()
    .toLowerCase(),
})
