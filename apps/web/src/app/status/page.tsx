import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingNotice } from '@/components/loading-notice';
import { HealthStatus } from '@/features/health/health-status';

export const metadata: Metadata = { title: 'Service status', robots: { index: false } };

export default function StatusPage() {
  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 py-14 sm:px-8"
    >
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Service status</h1>
        <p className="text-muted-foreground">A live check of the SeatLab booking API.</p>
      </header>
      <Suspense fallback={<LoadingNotice />}>
        <HealthStatus />
      </Suspense>
    </main>
  );
}
