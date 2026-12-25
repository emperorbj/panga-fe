"use client"

import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { PageHeader } from "@/components/shared/page"
import { SettingsSection } from "@/components/shared/settings-section"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useLeaveWorkspace, useRenameWorkspace } from "@/lib/api/queries"
import { nameSchema } from "@/lib/validation"

const schema = z.object({ name: nameSchema })

export function WorkspaceSettings() {
  const { workspace, isOwner } = useWorkspace()
  const router = useRouter()
  const rename = useRenameWorkspace(workspace.id)
  const leave = useLeaveWorkspace(workspace.id)
  const form = useForm({
    resolver: zodResolver(schema),
    values: { name: workspace.name },
    disabled: !isOwner,
  })

  return (
    <div className="space-y-10">
      <PageHeader title="Workspace settings" />
      <div className="divide-y">
        <SettingsSection
          title="Name"
          description={isOwner ? undefined : "Only owners can change it."}
        >
          <form
            noValidate
            onSubmit={form.handleSubmit(({ name }) =>
              rename.mutate(name, {
                onSuccess: () => toast.success("Workspace renamed"),
              })
            )}
          >
            <FieldGroup>
              <TextField
                label="Workspace name"
                error={form.formState.errors.name?.message}
                {...form.register("name")}
              />
              <FormError error={rename.error} />
              {isOwner && (
                <SubmitButton
                  pending={rename.isPending}
                  disabled={!form.formState.isDirty}
                  className="w-fit"
                >
                  Save name
                </SubmitButton>
              )}
            </FieldGroup>
          </form>
        </SettingsSection>
        <SettingsSection
          title="Leave workspace"
          description="A workspace needs at least one owner, so the last one can't leave."
        >
          <ConfirmDialog
            trigger={<Button variant="destructive">Leave workspace</Button>}
            title={`Leave ${workspace.name}?`}
            description="You lose access to its APIs and findings. An owner can invite you again."
            action="Leave"
            onConfirm={async () => {
              await leave.mutateAsync()
              toast.success(`You left ${workspace.name}`)
              router.replace("/w")
            }}
          />
        </SettingsSection>
      </div>
    </div>
  )
}
