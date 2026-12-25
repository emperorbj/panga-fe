"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { ApiForm } from "@/components/apis/api-fields"
import { useWorkspace } from "@/components/shell/workspace-context"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCreateApi } from "@/lib/api/queries"

export function AddApiDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const { workspace } = useWorkspace()
  const create = useCreateApi(workspace.id)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        create.reset()
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add an API</DialogTitle>
          <DialogDescription>
            Next, you prove that you own it. Nothing is scanned before that.
          </DialogDescription>
        </DialogHeader>
        <ApiForm
          action="Add API"
          urlHint="The https address that all endpoints start with."
          pending={create.isPending}
          error={create.error}
          onSubmit={(values) =>
            create.mutate(values, {
              onSuccess: (api) => {
                toast.success(`${api.name} added`)
                onOpenChange(false)
                router.push(`/w/${workspace.id}/apis/${api.id}`)
              },
            })
          }
        />
      </DialogContent>
    </Dialog>
  )
}
