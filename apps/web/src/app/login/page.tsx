import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { SignInForm } from '@/features/auth/sign-in-form';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default function LoginPage() {
  return (
    <main id="main-content" className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-14">
      <p className="text-center text-sm font-medium text-primary">
        Your next workshop starts here.
      </p>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>Welcome to SeatLab</h1>
          </CardTitle>
          <CardDescription>
            Sign in to reserve seats and recover your reservation requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignInForm />
        </CardContent>
        <CardFooter>
          <Link href="/workshops" className="text-sm underline underline-offset-4">
            Browse workshops first
          </Link>
        </CardFooter>
      </Card>
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        Use the account details provided by your workshop organizer.
      </p>
    </main>
  );
}
