import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingNotice } from '@/components/loading-notice';
import { WorkshopCatalog } from '@/features/workshops/workshop-catalog';

export const metadata: Metadata = {
  title: 'Workshops',
  description: 'Explore hands-on engineering workshops and reserve seats for your next challenge.',
};

export default function WorkshopsPage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-12 sm:px-8"
    >
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
          The workshop collection
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">Find your next workshop.</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Practical ideas, small groups and room to ask better questions. Choose a workshop to see
          its current availability.
        </p>
      </header>
      <Suspense fallback={<LoadingNotice />}>
        <WorkshopCatalog />
      </Suspense>
    </main>
  );
}
