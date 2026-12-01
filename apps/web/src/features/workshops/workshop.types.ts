import type { z } from 'zod';
import type { workshopSchema } from './workshop.schemas';

export type Workshop = z.infer<typeof workshopSchema>;
