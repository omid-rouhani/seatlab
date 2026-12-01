import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ServiceUnavailable } from '@/components/service-unavailable';
import { AccountMenu } from '@/features/auth/account-menu';
import { getCurrentUser } from '@/features/auth/get-current-user';
import { ReservationPanel } from '@/features/reservations/reservation-panel';
import { getWorkshop } from './get-workshops';

export async function WorkshopDetails({ params }: PageProps<'/workshops/[workshopId]'>) {
  await connection();
  const { workshopId } = await params;
  if (!z.uuidv7().safeParse(workshopId).success) notFound();
  let data: Awaited<ReturnType<typeof loadWorkshop>> | null = null;
  try {
    data = await loadWorkshop(workshopId);
  } catch {
    // Keep rendering and navigation outside the API error boundary.
  }
  if (!data) return <ServiceUnavailable />;
  const [user, workshop] = data;
  if (!workshop) notFound();
  return (
    <div className="flex flex-col gap-8">
      <AccountMenu user={user} />
      <Card>
        <CardHeader>
          <CardDescription>Engineering workshop</CardDescription>
          <CardTitle>
            <h1>{workshop.title}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p aria-live="polite" className="flex items-baseline gap-2">
            <strong className="text-3xl font-semibold tracking-tight">{workshop.available}</strong>
            <span className="text-muted-foreground">of {workshop.capacity} seats available</span>
          </p>
          <Separator />
          {user ? (
            <ReservationPanel
              key={`${user.id}:${workshop.id}`}
              actorId={user.id}
              workshopId={workshop.id}
            />
          ) : (
            <Button render={<Link href="/login" />} nativeButton={false}>
              Sign in to reserve seats
            </Button>
          )}
        </CardContent>
        <CardFooter>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Availability can change while you browse. Your seats are confirmed only when your
            reservation succeeds.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

function loadWorkshop(id: string) {
  return Promise.all([getCurrentUser(), getWorkshop(id)]);
}
