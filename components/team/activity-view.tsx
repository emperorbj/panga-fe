"use client"

import { ActivityIcon, LockIcon } from "lucide-react"

import { PageHeader, Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useApis, useAuditLog, useWorkspaceDetails } from "@/lib/api/queries"
import type { AuditEntry } from "@/lib/api/types"
import {
  formatDateTime,
  formatRelative,
  ROLE_LABELS,
  SCHEDULE_LABELS,
  STATUS_LABELS,
} from "@/lib/format"

const text = (value: unknown) => (typeof value === "string" ? value : "")
const label = (labels: Record<string, string>, value: unknown) =>
  (labels[text(value)] ?? text(value)).toLowerCase()
const size = (value: unknown) => (Array.isArray(value) ? value.length : 0)

/** What happened, as the end of a sentence that starts with a person. */
function describe(
  { action, details, targetId, actor }: AuditEntry,
  nameOf: (id: string) => string | undefined
): string {
  const d = details ?? {}
  const target = nameOf(targetId) ?? "something that is gone"
  switch (action) {
    case "WORKSPACE_RENAMED":
      return `renamed the workspace to ${text(d.name)}`
    case "INVITATION_CREATED":
      return `invited ${text(d.email) || "someone"} as ${label(ROLE_LABELS, d.role)}`
    case "INVITATION_CANCELLED":
      return "cancelled an invitation"
    case "MEMBER_JOINED":
      return `joined as ${label(ROLE_LABELS, d.role)}`
    case "MEMBER_ROLE_CHANGED":
      return `changed the role of ${target} to ${label(ROLE_LABELS, d.role)}`
    case "MEMBER_REMOVED":
      return actor?.id === targetId
        ? "left the workspace"
        : `removed ${nameOf(targetId) ?? "a member"}`
    case "API_CREATED":
      return `added the API ${nameOf(targetId) ?? text(d.name)}`
    case "API_UPDATED":
      return `changed ${target}`
    case "API_DELETED":
      return `deleted ${text(d.name) ? `the API ${text(d.name)}` : "an API"}`
    case "CREDENTIAL_SAVED":
      return `saved a key for ${target}`
    case "CREDENTIAL_REMOVED":
      return `removed the key of ${target}`
    case "HOST_VERIFIED":
      return `verified ${text(d.host)}`
    case "OPENAPI_IMPORTED":
      return `imported endpoints for ${target}: ${size(d.added)} added, ${size(d.removed)} removed`
    case "PATH_VALUES_SAVED":
      return `changed the path values of ${text(d.method)} ${text(d.path)}`
    case "SCAN_STARTED":
      return `started a scan of ${target}`
    case "FINDING_STATUS_CHANGED":
      return `marked a finding on ${text(d.path) === "*" ? target : `${text(d.method)} ${text(d.path)}`} as ${label(STATUS_LABELS, d.status)}`
    case "SCHEDULE_CHANGED":
      return `set scheduled scans of ${target} to ${label(SCHEDULE_LABELS, d.schedule)}`
    default:
      return action.toLowerCase().replaceAll("_", " ")
  }
}

export function ActivityView() {
  const { workspace, isOwner } = useWorkspace()
  const log = useAuditLog(workspace.id, isOwner)
  const apis = useApis(workspace.id)
  const details = useWorkspaceDetails(workspace.id)

  const names = new Map([
    ...(apis.data ?? []).map(({ id, name }) => [id, name] as const),
    ...(details.data?.members ?? []).map(
      ({ userId, email }) => [userId, email] as const
    ),
  ])

  return (
    <div className="space-y-8">
      <PageHeader
        title="Activity"
        description="Who changed what, newest first"
      />
      {!isOwner ? (
        <EmptyState
          icon={LockIcon}
          title="Only for owners"
          description="Ask an owner of this workspace if you need to see its activity."
        />
      ) : log.isPending || apis.isPending || details.isPending ? (
        <div
          role="status"
          aria-label="Loading activity"
          className="divide-y rounded-xl border bg-card"
        >
          {[62, 48, 70, 55, 66, 44].map((width, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-6 px-5 py-3.5"
            >
              <div className="flex-1">
                <Skeleton className="h-4" style={{ width: `${width}%` }} />
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : !log.data ? (
        <ErrorState
          error={log.error}
          onRetry={log.refetch}
          what="the activity"
        />
      ) : log.data.pages[0].entries.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="Nothing happened yet"
          description="Changes to APIs, people and findings show up here."
        />
      ) : (
        <>
          <Panel flush>
            <ol className="divide-y">
              {log.data.pages
                .flatMap(({ entries }) => entries)
                .map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3.5 text-sm"
                  >
                    <p className="min-w-0 break-words">
                      <span className="font-medium">
                        {entry.actor?.email ?? "Deleted account"}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {describe(entry, (id) => names.get(id))}
                      </span>
                    </p>
                    <time
                      dateTime={entry.createdAt}
                      title={formatDateTime(entry.createdAt)}
                      className="text-muted-foreground"
                    >
                      {formatRelative(entry.createdAt)}
                    </time>
                  </li>
                ))}
            </ol>
          </Panel>
          {log.hasNextPage && (
            <div className="text-center">
              <Button
                variant="outline"
                disabled={log.isFetchingNextPage}
                onClick={() => log.fetchNextPage()}
              >
                {log.isFetchingNextPage && <Spinner />}
                {log.isFetchNextPageError ? "Try again" : "Show older"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
