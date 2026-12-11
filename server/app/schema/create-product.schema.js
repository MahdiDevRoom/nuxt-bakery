import { z } from 'zod';

export default z.object({
  slug: z
    .string({ error: 'Slug must be a string.' })
    .trim()
    .min(1, 'Slug is required.')
    .max(100, 'Slug cannot exceed 100 characters.')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format.'),

  name: z
    .string({ error: 'Name must be a string.' })
    .trim()
    .min(1, 'Name is required.')
    .max(100, 'Name cannot exceed 100 characters.'),

  description: z
    .string({ error: 'Description must be a string.' })
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters.')
    .optional()
    .default(''),

  price: z
  .string()
  .regex(/^\d+(?:\.\d{1,2})?$/, 'Price must have at most 2 decimal places.')
  .transform(Number)
  .pipe(z.number().positive()),

  categories: z
    .string()
    .min(1, 'At least one category is required.')
    .transform((value, ctx) => {
      try {
        return JSON.parse(value);
      } catch {
        ctx.issues.push({
          code: 'invalid_format',
          message: 'Categories must be a valid JSON array.',
          input: value,
        });

        return z.NEVER;
      }
    })
    .pipe(z.array(z.number().int().positive()).min(1, 'At least one category is required.')),
});
