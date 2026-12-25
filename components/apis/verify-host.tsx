"use client"

import { ShieldCheckIcon } from "lucide-react"
import { toast } from "sonner"

import { CodeLine } from "@/components/shared/copy-button"
import { FormError } from "@/components/shared/form"
import { ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useApiParams } from "@/hooks/use-api-params"
import { useVerification, useVerifyHost } from "@/lib/api/queries"
import { formatDate } from "@/lib/format"

export function VerifyHost() {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const verification = useVerification(workspaceId, apiId)
  const verify = useVerifyHost(workspaceId, apiId)

  if (verification.isPending) {
    return <Skeleton className="h-40 w-full" />
  }
  if (!verification.data) {
    return (
      <ErrorState
        error={verification.error}
        onRetry={verification.refetch}
        what="the verification"
        className="py-6"
      />
    )
  }
  const { host, fileUrl, code, verifiedAt } = verification.data

  return (
    <div className="max-w-2xl space-y-5">
      {verifiedAt ? (
        <p className="flex items-start gap-2.5 text-sm">
          <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-good-ink" />
          <span>
            {host} was verified on {formatDate(verifiedAt)}. Keep the file
            online: every scheduled scan checks it first.
          </span>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Put this code in a public text file on your server. One code covers
          all APIs on {host}.
        </p>
      )}
      <div className="space-y-1.5">
        <p className="text-sm font-medium">The file must contain only</p>
        <CodeLine>{code}</CodeLine>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">And be reachable at</p>
        <CodeLine>{fileUrl}</CodeLine>
      </div>
      {!verifiedAt && canEdit && (
        <>
          <FormError error={verify.error} />
          <Button
            disabled={verify.isPending}
            onClick={() =>
              verify.mutate(undefined, {
                onSuccess: () => toast.success(`${host} is verified`),
              })
            }
          >
            {verify.isPending ? <Spinner /> : <ShieldCheckIcon />}
            {verify.isPending ? "Checking the file" : "Check the file"}
          </Button>
        </>
      )}
    </div>
  )
}
