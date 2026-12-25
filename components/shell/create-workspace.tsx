"use client"

import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { useCreateWorkspace } from "@/lib/api/queries"
import { nameSchema } from "@/lib/validation"

const schema = z.object({ name: nameSchema })

export function CreateWorkspaceForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter()
  const create = useCreateWorkspace()
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "" },
  })

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(({ name }) =>
        create.mutate(name, {
          onSuccess: (workspace) => {
            toast.success(`${workspace.name} is ready`)
            router.push(`/w/${workspace.id}`)
            onDone?.()
          },
        })
      )}
    >
      <FieldGroup>
        <TextField
          label="Name"
          placeholder="Shop Team"
          autoFocus
          error={form.formState.errors.name?.message}
          {...form.register("name")}
        />
        <FormError error={create.error} />
        <SubmitButton pending={create.isPending}>Create workspace</SubmitButton>
      </FieldGroup>
    </form>
  )
}

export function CreateWorkspaceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New workspace</DialogTitle>
          <DialogDescription>
            It gets its own APIs, people and activity log. You become its owner.
          </DialogDescription>
        </DialogHeader>
        <CreateWorkspaceForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
