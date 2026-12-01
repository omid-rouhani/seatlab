import Link from 'next/link';
import { Separator } from './ui/separator';

export function SiteFooter() {
  return (
    <footer className="mt-auto">
      <Separator />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-7 text-sm text-muted-foreground sm:px-8">
        <p>SeatLab. A place to build, together.</p>
        <nav aria-label="Footer navigation" className="flex gap-5">
          <Link href="/login" className="hover:text-foreground">
            Your account
          </Link>
          <Link href="/status" className="hover:text-foreground">
            Service status
          </Link>
        </nav>
      </div>
    </footer>
  );
}
