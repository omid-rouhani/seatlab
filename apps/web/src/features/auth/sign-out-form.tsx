'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { signOutAction } from './sign-out.action';

function SignOutButton() {
  // This component is a child of the form whose submission it observes.
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" disabled={pending}>
      {pending && <Spinner data-icon="inline-start" />} Sign out
    </Button>
  );
}

export function SignOutForm() {
  const [state, action] = useActionState(signOutAction, { message: null });
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <SignOutButton />
      {state.message && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
    </form>
  );
}
