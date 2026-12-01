import Link from 'next/link';
import { SignOutForm } from './sign-out-form';
import type { SessionUser } from './auth.types';

export function AccountMenu({ user }: { user: SessionUser | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {user ? (
        <>
          <p className="text-sm">
            {user.displayName}{' '}
            <span dir="ltr" className="text-muted-foreground">
              ({user.email})
            </span>
          </p>
          <SignOutForm />
        </>
      ) : (
        <Link href="/login" className="text-sm underline underline-offset-4">
          Sign in to reserve
        </Link>
      )}
    </div>
  );
}
