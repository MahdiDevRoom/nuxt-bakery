import { z } from 'zod';

export default z.object({
  username: z
    .string({ error: 'Username must be a string' })
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers and underscores'),

  email: z
    .email({ error: 'Invalid email address' })
    .trim()
    .toLowerCase(),

  password: z
    .string({ error: 'Password must be a string' })
    .trim()
    .min(8, 'Password must be at least 8 characters')
    .max(32, 'Password cannot exceed 32 characters')
    .regex(/^[a-zA-Z0-9\-*$@_]+$/, 'Password can only contain letters, numbers and - * $ @ _'),
});