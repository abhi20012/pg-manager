import { z } from 'zod';

export const idSchema = z.string().min(1).max(40);

// Returns parsed data, or sends a 400 and returns null
export function parse(schema, data, res) {
  const result = schema.safeParse(data);
  if (!result.success) {
    res.status(400).json({
      error: 'Validation failed',
      details: result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
    return null;
  }
  return result.data;
}
