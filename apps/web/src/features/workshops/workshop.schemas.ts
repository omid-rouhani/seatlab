import { z } from 'zod';

export const workshopSchema = z.strictObject({
  id: z.uuidv7(),
  slug: z.string(),
  title: z.string(),
  capacity: z.number().int().nonnegative(),
  available: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

export const workshopsSchema = z.array(workshopSchema).max(20);
