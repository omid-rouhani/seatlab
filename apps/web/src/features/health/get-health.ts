import 'server-only';
import { healthSchema, type HealthResponse } from './health.schema';

export async function getHealth(): Promise<HealthResponse> {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) throw new Error('API_BASE_URL is missing');

  const response = await fetch(new URL('/api/health', baseUrl), {
    cache: 'no-store',
    signal: AbortSignal.timeout(3000),
  });

  if (!response.ok) throw new Error(`API returned ${response.status}`);

  const payload: unknown = await response.json();
  return healthSchema.parse(payload);
}
