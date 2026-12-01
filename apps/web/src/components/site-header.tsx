import Link from 'next/link';
import { SeatLabMark } from './seatlab-mark';
import { Separator } from './ui/separator';

export function SiteHeader() {
  return (
    <header>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <SeatLabMark />
          <span className="text-xl">SeatLab</span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-5 text-sm font-medium sm:gap-8"
        >
          <Link href="/workshops" className="hover:text-primary">
            Workshops
          </Link>
          <Link href="/#how-it-works" className="text-muted-foreground hover:text-foreground">
            How it works
          </Link>
        </nav>
      </div>
      <Separator />
    </header>
  );
}
