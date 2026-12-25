"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import {
  FormError,
  LabelSelect,
  SubmitButton,
  TextField,
} from "@/components/shared/form"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import type { ApiInput } from "@/lib/api/queries"
import { ENVIRONMENT_LABELS } from "@/lib/format"
import { baseUrlSchema, nameSchema } from "@/lib/validation"

const schema = z.object({
  name: nameSchema,
  baseUrl: baseUrlSchema,
  environment: z.enum(["PRODUCTION", "STAGING", "DEVELOPMENT"]),
})

/** The form for a new API, and for changing one. */
export function ApiForm({
  initial,
  onSubmit,
  pending,
  error,
  action,
  urlHint,
  disabled,
}: {
  initial?: ApiInput
  onSubmit: (values: ApiInput) => void
  pending: boolean
  error: unknown
  action: string
  urlHint: string
  disabled?: boolean
}) {
  const form = useForm<ApiInput>({
    resolver: zodResolver(schema),
    disabled,
    values: initial,
    defaultValues: { name: "", baseUrl: "", environment: "PRODUCTION" },
  })
  const { errors, isDirty } = form.formState

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <TextField
          label="Name"
          placeholder="Shop API"
          error={errors.name?.message}
          {...form.register("name")}
        />
        <TextField
          label="Base URL"
          type="url"
          inputMode="url"
          placeholder="https://api.shop.com/v1"
          className="font-mono text-[13px]"
          hint={urlHint}
          error={errors.baseUrl?.message}
          {...form.register("baseUrl")}
        />
        <Field>
          <FieldLabel htmlFor="environment">Environment</FieldLabel>
          <Controller
            control={form.control}
            name="environment"
            render={({ field }) => (
              <LabelSelect
                id="environment"
                className="w-full"
                labels={ENVIRONMENT_LABELS}
                value={field.value}
                onChange={field.onChange}
                disabled={disabled}
              />
            )}
          />
        </Field>
        <FormError error={error} />
        {!disabled && (
          <SubmitButton
            pending={pending}
            disabled={!!initial && !isDirty}
            className="w-fit"
          >
            {action}
          </SubmitButton>
        )}
      </FieldGroup>
    </form>
  )
}
