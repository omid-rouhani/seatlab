import 'server-only';
import { fetchApi } from '@/lib/api';
import { workshopSchema, workshopsSchema } from './workshop.schemas';

export async function getWorkshops() {
  const response = await fetchApi('/api/workshops');
  if (!response.ok) throw new Error('Workshops service is unavailable');
  const payload: unknown = await response.json();
  return workshopsSchema.parse(payload);
}

export async function getWorkshop(id: string) {
  const response = await fetchApi(`/api/workshops/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Workshop service is unavailable');
  const payload: unknown = await response.json();
  return workshopSchema.parse(payload);
}
