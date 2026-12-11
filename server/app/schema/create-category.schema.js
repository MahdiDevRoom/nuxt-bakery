import { z } from 'zod';

export default z.object({
  slug: z
    .string({ error: 'Slug must be a string' })
    .trim()
    .min(1, 'Slug is required')
    .max(32, 'Slug cannot exceed 32 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug can only contain lowercase letters, numbers and hyphens'),

  name: z
    .string({ error: 'Name must be a string' })
    .trim()
    .min(1, 'Name is required')
    .max(32, 'Name cannot exceed 32 characters'),
});