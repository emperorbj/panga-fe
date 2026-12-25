"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { ApiForm } from "@/components/apis/api-fields"
import { CredentialForm } from "@/components/apis/credential-form"
import { VerifyHost } from "@/components/apis/verify-host"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { LabelSelect } from "@/components/shared/form"
import { SettingsSection } from "@/components/shared/settings-section"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useApiParams } from "@/hooks/use-api-params"
import {
  useApi,
  useDeleteApi,
  useSetSchedule,
  useUpdateApi,
  useVerification,
} from "@/lib/api/queries"
import { formatRelative, hostOf, SCHEDULE_LABELS } from "@/lib/format"

export function ApiSettings() {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const router = useRouter()
  const { data: api } = useApi(workspaceId, apiId) // ApiShell shows its errors
  const verification = useVerification(workspaceId, apiId)
  const update = useUpdateApi(workspaceId, apiId)
  const setSchedule = useSetSchedule(workspaceId, apiId)
  const remove = useDeleteApi(workspaceId, apiId)

  if (!api) {
    return (
      <div role="status" aria-label="Loading settings" className="divide-y">
        {[56, 24, 48].map((height) => (
          <div
            key={height}
            className="grid gap-6 py-8 first:pt-0 lg:grid-cols-[16rem_minmax(0,1fr)]"
          >
            <Skeleton className="h-10 w-40" />
            <Skeleton
              className="w-full max-w-xl"
              style={{ height: height * 4 }}
            />
          </div>
        ))}
      </div>
    )
  }
  const { name, baseUrl, environment } = api
  const isVerified = !!verification.data?.verifiedAt

  return (
    <div className="divide-y">
      <SettingsSection title="Details">
        <ApiForm
          initial={{ name, baseUrl, environment }}
          action="Save changes"
          urlHint="Another host or port needs its own verification, and removes the saved key."
          pending={update.isPending}
          error={update.error}
          disabled={!canEdit}
          onSubmit={(values) =>
            update.mutate(values, {
              onSuccess: () => {
                toast.success("Changes saved", {
                  description:
                    hostOf(values.baseUrl) !== hostOf(baseUrl)
                      ? "Verify the new host before the next scan."
                      : undefined,
                })
              },
            })
          }
        />
      </SettingsSection>

      <SettingsSection
        title="Scheduled scans"
        description="The first one starts within 30 minutes."
      >
        <LabelSelect
          aria-label="Scheduled scans"
          className="w-48"
          labels={SCHEDULE_LABELS}
          value={api.schedule}
          disabled={!canEdit || !isVerified || setSchedule.isPending}
          onChange={(schedule) =>
            setSchedule.mutate(schedule, {
              onSuccess: () =>
                toast.success(
                  schedule === "OFF"
                    ? "Scheduled scans are off"
                    : `Panga now scans ${SCHEDULE_LABELS[schedule].toLowerCase()}`
                ),
            })
          }
        />
        <p className="mt-2 text-sm text-muted-foreground">
          {verification.data && !isVerified
            ? "Verify the host first."
            : api.nextScanAt
              ? `Next scan ${formatRelative(api.nextScanAt)}.`
              : "Panga only scans when someone asks."}
        </p>
      </SettingsSection>

      <SettingsSection
        title="Test key"
        description="Lets scans compare a real login with a missing and a made-up one."
      >
        <CredentialForm />
      </SettingsSection>

      <SettingsSection title="Ownership">
        <VerifyHost />
      </SettingsSection>

      {canEdit && (
        <SettingsSection
          title="Delete this API"
          description="Its endpoints, scans and findings go with it."
        >
          <ConfirmDialog
            trigger={<Button variant="destructive">Delete API</Button>}
            title={`Delete ${api.name}?`}
            description="This also deletes its endpoints, scans and findings. You can't undo it."
            action="Delete API"
            onConfirm={async () => {
              await remove.mutateAsync()
              toast.success(`${api.name} deleted`)
              router.replace(`/w/${workspaceId}`)
            }}
          />
        </SettingsSection>
      )}
    </div>
  )
}
