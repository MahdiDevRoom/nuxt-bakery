import { z } from 'zod';

export default z.object({
  username: z
    .string({ error: 'Username must be a string' })
    .trim()
    .min(1, 'Username is required'),

  password: z
    .string({ error: 'Password must be a string' })
    .min(1, 'Password is required'),
});