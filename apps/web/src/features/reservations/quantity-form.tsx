'use client';

import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { quantityFormSchema } from './reservation.schemas';
import type { QuantityFormInput, QuantityFormValues } from './reservation.types';

interface QuantityFormProps {
  onValid: (values: QuantityFormValues) => void;
  disabled: boolean;
}

export function QuantityForm({ onValid, disabled }: QuantityFormProps) {
  const form = useForm<QuantityFormInput, unknown, QuantityFormValues>({
    resolver: zodResolver(quantityFormSchema),
    defaultValues: { quantity: '1' },
  });
  return (
    <form
      method="post"
      onSubmit={form.handleSubmit(onValid)}
      noValidate
      className="flex flex-col gap-5"
    >
      <FieldGroup>
        <Controller
          name="quantity"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} data-disabled={disabled}>
              <FieldLabel htmlFor="quantity">Number of seats</FieldLabel>
              <Input
                {...field}
                id="quantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={10}
                step={1}
                disabled={disabled}
                aria-invalid={fieldState.invalid}
                aria-describedby={
                  fieldState.invalid ? 'quantity-help quantity-error' : 'quantity-help'
                }
              />
              <FieldDescription id="quantity-help">
                Reserve between 1 and 10 seats in one request.
              </FieldDescription>
              {fieldState.invalid && <FieldError id="quantity-error" errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
      <Button type="submit" disabled={disabled || form.formState.isSubmitting} size="lg">
        Reserve seats
      </Button>
    </form>
  );
}
