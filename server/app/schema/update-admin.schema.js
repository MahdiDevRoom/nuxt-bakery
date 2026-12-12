import registerSchema from './register.schema.js';

export default registerSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided.' }
);