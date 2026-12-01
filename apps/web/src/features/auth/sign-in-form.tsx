'use client';

import { startTransition, useActionState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { signInSchema } from './auth.schemas';
import { signInAction } from './sign-in.action';
import type { SignInInput } from './auth.types';

export function SignInForm() {
  const [state, dispatch, pending] = useActionState(signInAction, {
    status: 'idle',
  });
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });
  function onSubmit(values: SignInInput) {
    // RHF handles input UX; the action validates the same input again on the server.
    startTransition(() => dispatch(values));
  }
  return (
    <form
      method="post"
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-5"
    >
      <FieldGroup>
        {(['email', 'password'] as const).map((name) => (
          <Controller
            key={name}
            name={name}
            control={form.control}
            render={({ field, fieldState }) => {
              const serverError =
                state.status === 'error' ? state.fieldErrors?.[name]?.[0] : undefined;
              const message = fieldState.error?.message ?? serverError;
              return (
                <Field data-invalid={Boolean(message)} data-disabled={pending}>
                  <FieldLabel htmlFor={name}>
                    {name === 'email' ? 'Email address' : 'Password'}
                  </FieldLabel>
                  <Input
                    {...field}
                    id={name}
                    type={name}
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={name === 'email' ? 254 : 128}
                    dir="ltr"
                    autoComplete={name === 'email' ? 'username' : 'current-password'}
                    disabled={pending}
                    aria-invalid={Boolean(message)}
                    aria-describedby={message ? `${name}-error` : undefined}
                  />
                  {message && <FieldError id={`${name}-error`}>{message}</FieldError>}
                </Field>
              );
            }}
          />
        ))}
      </FieldGroup>
      {state.status === 'error' && (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" disabled={pending || form.formState.isSubmitting} size="lg">
        {pending && <Spinner data-icon="inline-start" />} {pending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}
