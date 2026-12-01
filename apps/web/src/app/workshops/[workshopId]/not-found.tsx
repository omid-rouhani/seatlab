import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function WorkshopNotFound() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-2xl flex-col items-start gap-5 px-5 py-16 sm:px-8"
    >
      <h1 className="text-3xl font-semibold tracking-tight">Workshop not found</h1>
      <p className="text-muted-foreground">
        This workshop may no longer be available. Browse the collection to find another one.
      </p>
      <Button render={<Link href="/workshops" />} nativeButton={false}>
        Back to workshops
      </Button>
    </main>
  );
}
