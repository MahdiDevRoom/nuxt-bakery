import { z } from 'zod';
import createCategorySchema from './create-category.schema.js';

export default z.object({
  slug: createCategorySchema.shape.slug.optional(),
  name: createCategorySchema.shape.name.optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided.' }
);