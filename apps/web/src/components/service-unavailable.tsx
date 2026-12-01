import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function ServiceUnavailable() {
  return (
    <Alert variant="destructive">
      <AlertTitle>Booking service unavailable</AlertTitle>
      <AlertDescription>
        We could not load the latest information. Please refresh the page in a moment.
      </AlertDescription>
    </Alert>
  );
}
