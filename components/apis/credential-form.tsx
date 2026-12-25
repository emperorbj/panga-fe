"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { LockKeyholeIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import {
  FormError,
  LabelSelect,
  SubmitButton,
  TextField,
} from "@/components/shared/form"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { useApiParams } from "@/hooks/use-api-params"
import {
  useApi,
  useRemoveCredential,
  useSaveCredential,
} from "@/lib/api/queries"

const schema = z
  .object({
    type: z.enum(["BEARER", "API_KEY"]),
    headerName: z.string().trim().max(100),
    secret: z
      .string()
      .trim()
      .min(1, "Enter the key")
      .max(8192, "This key is too long")
      .regex(/^[\x21-\x7e]*$/, "Use plain text without spaces"),
  })
  .refine(
    ({ type, headerName }) => type === "BEARER" || /^[\w-]+$/.test(headerName),
    { path: ["headerName"], message: "Enter a header name, such as X-API-Key" }
  )
type Values = z.infer<typeof schema>

const empty: Values = { type: "BEARER", headerName: "X-API-Key", secret: "" }

export function CredentialForm({ onDone }: { onDone?: () => void }) {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const { data: api } = useApi(workspaceId, apiId)
  const save = useSaveCredential(workspaceId, apiId)
  const remove = useRemoveCredential(workspaceId, apiId)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: empty,
  })
  const { errors } = form.formState
  // eslint-disable-next-line react-hooks/incompatible-library -- only this form uses it
  const type = form.watch("type")

  if (!api) {
    return <Skeleton className="h-44 w-full" />
  }

  return (
    <div className="space-y-5">
      {api.credentialType && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-3 py-2.5 text-sm">
          <LockKeyholeIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex-1">
            {api.credentialType === "BEARER"
              ? "A bearer token is saved"
              : `A key for ${api.credentialHeader} is saved`}
          </span>
          {canEdit && (
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="ghost">
                  Remove
                </Button>
              }
              title="Remove the saved key?"
              description="Scans can then only check these endpoints without a real login."
              action="Remove key"
              onConfirm={async () => {
                await remove.mutateAsync()
                toast.success("Key removed")
              }}
            />
          )}
        </div>
      )}
      {canEdit ? (
        <form
          noValidate
          onSubmit={form.handleSubmit(({ type, headerName, secret }) =>
            save.mutate(
              { type, secret, ...(type === "API_KEY" && { headerName }) },
              {
                onSuccess: () => {
                  toast.success("Key saved and encrypted")
                  form.reset(empty)
                  onDone?.()
                },
              }
            )
          )}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="credential-type">Type</FieldLabel>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <LabelSelect
                    id="credential-type"
                    className="w-full"
                    labels={{
                      BEARER: "Bearer token",
                      API_KEY: "API key in a header",
                    }}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </Field>
            {type === "API_KEY" && (
              <TextField
                label="Header name"
                className="font-mono text-[13px]"
                error={errors.headerName?.message}
                {...form.register("headerName")}
              />
            )}
            <TextField
              label={type === "BEARER" ? "Token" : "Key"}
              type="password"
              autoComplete="off"
              className="font-mono text-[13px]"
              hint={
                type === "BEARER"
                  ? "Only the token, without the word Bearer. Stored encrypted and never shown again."
                  : "Stored encrypted and never shown again."
              }
              error={errors.secret?.message}
              {...form.register("secret")}
            />
            <FormError error={save.error} />
            <SubmitButton pending={save.isPending} className="w-fit">
              {api.credentialType ? "Replace key" : "Save key"}
            </SubmitButton>
          </FieldGroup>
        </form>
      ) : (
        !api.credentialType && (
          <p className="text-sm text-muted-foreground">No key is saved.</p>
        )
      )}
    </div>
  )
}
