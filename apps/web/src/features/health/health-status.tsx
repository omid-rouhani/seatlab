import { connection } from 'next/server';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getHealth } from './get-health';

export async function HealthStatus() {
  await connection();
  let health: Awaited<ReturnType<typeof getHealth>> | null = null;
  try {
    health = await getHealth();
  } catch {
    console.error('API health check failed');
  }
  if (!health) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Booking API unavailable</AlertTitle>
        <AlertDescription>
          We could not reach the booking service. Please try again shortly.
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert role="status">
      <AlertTitle>Booking API is responding</AlertTitle>
      <AlertDescription>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt>Status</dt>
          <dd>{health.status}</dd>
          <dt>Service</dt>
          <dd className="font-mono">{health.service}</dd>
        </dl>
        <p>This connectivity check does not verify every booking operation.</p>
      </AlertDescription>
    </Alert>
  );
}
