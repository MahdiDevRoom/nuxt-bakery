import { z } from 'zod';
import createProductSchema from './create-product.schema.js';

export default z.object({
  slug: createProductSchema.shape.slug.optional(),
  name: createProductSchema.shape.name.optional(),
  description: createProductSchema.shape.description.optional(),
  price: createProductSchema.shape.price.optional(),
  categories: createProductSchema.shape.categories.optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided.' }
);
