import type { workshops } from '../database/schema.js';

export type WorkshopRow = Pick<
  typeof workshops.$inferSelect,
  'id' | 'slug' | 'title' | 'capacity' | 'available' | 'createdAt'
>;

export type WorkshopResponse = Omit<WorkshopRow, 'createdAt'> & {
  createdAt: string;
};
