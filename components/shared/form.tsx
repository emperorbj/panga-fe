"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { OctagonXIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { errorMessage } from "@/lib/api/errors"

/** An input with its label, hint and error. Works with register(). */
export function TextField({
  label,
  hint,
  error,
  id,
  ...props
}: {
  label: React.ReactNode
  hint?: React.ReactNode
  error?: string
} & React.ComponentProps<typeof Input>) {
  const generated = React.useId()
  const inputId = id ?? generated
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <Input
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {error ? (
        <FieldError id={`${inputId}-hint`}>{error}</FieldError>
      ) : (
        hint && (
          <FieldDescription id={`${inputId}-hint`}>{hint}</FieldDescription>
        )
      )}
    </Field>
  )
}

/** What the API said about the whole form. */
export function FormError({ error }: { error: unknown }) {
  return (
    <AnimatePresence initial={false}>
      {error ? (
        <motion.div
          role="alert"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
        >
          <p className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm text-destructive">
            <OctagonXIcon className="mt-0.5 size-4 shrink-0" />
            {errorMessage(error)}
          </p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function SubmitButton({
  pending,
  children,
  disabled,
  ...props
}: { pending: boolean } & React.ComponentProps<typeof Button>) {
  return (
    <Button type="submit" disabled={pending || disabled} {...props}>
      {pending && <Spinner />}
      {children}
    </Button>
  )
}

export function LabelSelect<Value extends string>({
  value,
  onChange,
  labels,
  ...props
}: {
  value: Value
  onChange: (value: Value) => void
  labels: Partial<Record<Value, string>>
} & Omit<
  React.ComponentProps<typeof SelectTrigger>,
  "value" | "onChange" | "children"
>) {
  const items = (Object.entries(labels) as [Value, string][]).map(
    ([value, label]) => ({ value, label })
  )
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => next && onChange(next as Value)}
    >
      <SelectTrigger {...props}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
