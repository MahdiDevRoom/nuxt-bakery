
import { z } from 'zod';

export default z.object({
  order: z
    .enum(['price', 'name'])
    .default('name'),

  sort: z
    .enum(['asc', 'desc'])
    .default('asc'),

  available: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .default('false'),

  category: z
    .union([
      z.string(),
      z.array(z.string()),
    ])
    .optional()
    .transform((value) => {
      if (!value) return [];
      return Array.isArray(value) ? value : [value];
    }),

  page: z
    .string()
    .default('1')
    .transform(Number)
    .pipe(z.number().int().min(1)),

  limit: z
    .string()
    .default('12')
    .transform(Number)
    .pipe(z.number().int().min(1).max(100)),

  search: z
    .string()
    .trim()
    .max(100)
    .default(''),
});
