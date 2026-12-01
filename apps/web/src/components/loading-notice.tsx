import { Spinner } from '@/components/ui/spinner';

export function LoadingNotice() {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner /> Loading the latest availability...
    </p>
  );
}
