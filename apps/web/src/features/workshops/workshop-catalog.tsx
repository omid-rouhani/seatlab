import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowRightIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ServiceUnavailable } from '@/components/service-unavailable';
import { AccountMenu } from '@/features/auth/account-menu';
import { getCurrentUser } from '@/features/auth/get-current-user';
import { getWorkshops } from './get-workshops';

export async function WorkshopCatalog() {
  await connection();
  let data: Awaited<ReturnType<typeof loadCatalog>> | null = null;
  try {
    data = await loadCatalog();
  } catch {
    // Render the failure state outside the fetch boundary.
  }
  if (!data) return <ServiceUnavailable />;
  const [user, workshops] = data;
  return (
    <div className="flex flex-col gap-8">
      <AccountMenu user={user} />
      {workshops.length === 0 ? (
        <Alert>
          <AlertTitle>No workshops published yet</AlertTitle>
          <AlertDescription>Check back soon for the next collection.</AlertDescription>
        </Alert>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {workshops.map((workshop) => (
            <Card key={workshop.id} className="h-full">
              <CardHeader>
                <CardDescription>Engineering workshop</CardDescription>
                <CardTitle>
                  <h2>{workshop.title}</h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="flex items-baseline gap-2">
                  <strong className="text-3xl font-semibold tracking-tight">
                    {workshop.available}
                  </strong>
                  <span className="text-sm text-muted-foreground">
                    of {workshop.capacity} seats available
                  </span>
                </p>
              </CardContent>
              <CardFooter className="mt-auto">
                <Button
                  variant="outline"
                  className="w-full"
                  render={<Link href={`/workshops/${workshop.id}`} />}
                  nativeButton={false}
                >
                  View workshop <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function loadCatalog() {
  return Promise.all([getCurrentUser(), getWorkshops()]);
}
