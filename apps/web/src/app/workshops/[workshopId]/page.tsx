import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { LoadingNotice } from '@/components/loading-notice';
import { WorkshopDetails } from '@/features/workshops/workshop-details';

export const metadata: Metadata = { title: 'Reserve your seats' };

export default function WorkshopPage(props: PageProps<'/workshops/[workshopId]'>) {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-12 sm:px-8"
    >
      <Link
        href="/workshops"
        className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" /> Back to workshops
      </Link>
      <Suspense fallback={<LoadingNotice />}>
        <WorkshopDetails {...props} />
      </Suspense>
    </main>
  );
}
