"use client"

import { MailPlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { LabelSelect } from "@/components/shared/form"
import { PageHeader, Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { InviteDialog } from "@/components/team/invite-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useCancelInvitation,
  useChangeRole,
  useInvitations,
  useRemoveMember,
  useWorkspaceDetails,
} from "@/lib/api/queries"
import type { WorkspaceMember } from "@/lib/api/types"
import { formatDate, formatRelative, plural, ROLE_LABELS } from "@/lib/format"

export function TeamView() {
  const { workspace, isOwner } = useWorkspace()
  const details = useWorkspaceDetails(workspace.id)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Team"
        description="Owners manage people. Members run scans. Viewers can only look."
      >
        {isOwner && <InviteDialog />}
      </PageHeader>
      {details.isPending ? (
        <RowsSkeleton label="Loading the team" />
      ) : !details.data ? (
        <ErrorState
          error={details.error}
          onRetry={details.refetch}
          what="the team"
        />
      ) : (
        <Members members={details.data.members} />
      )}
      {isOwner && <Invitations />}
    </div>
  )
}

function Members({ members }: { members: WorkspaceMember[] }) {
  const { me, workspace, isOwner } = useWorkspace()
  const changeRole = useChangeRole(workspace.id)
  const remove = useRemoveMember(workspace.id)

  return (
    <Panel title={plural(members.length, "person", "people")} flush>
      <ul className="divide-y border-t">
        {members.map(({ userId, email, role, joinedAt }) => {
          const isMe = userId === me.id
          return (
            <li
              key={userId}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground/8 font-medium uppercase">
                {email[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {email}
                  {isMe && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (you)
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  Joined {formatDate(joinedAt)}
                </p>
              </div>
              {isOwner && !isMe ? (
                <>
                  <LabelSelect
                    aria-label={`Role of ${email}`}
                    className="w-28"
                    labels={ROLE_LABELS}
                    value={role}
                    disabled={changeRole.isPending}
                    onChange={(next) =>
                      next !== role &&
                      changeRole.mutate(
                        { userId, role: next },
                        {
                          onSuccess: () =>
                            toast.success(
                              `${email} now has the role ${ROLE_LABELS[next].toLowerCase()}`
                            ),
                        }
                      )
                    }
                  />
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${email}`}
                      >
                        <Trash2Icon />
                      </Button>
                    }
                    title={`Remove ${email}?`}
                    description={`They lose access to ${workspace.name} right away. You can invite them again.`}
                    action="Remove"
                    onConfirm={async () => {
                      await remove.mutateAsync(userId)
                      toast.success(`${email} removed`)
                    }}
                  />
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {ROLE_LABELS[role]}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Invitations() {
  const { workspace, isOwner } = useWorkspace()
  const invitations = useInvitations(workspace.id, isOwner)
  const cancel = useCancelInvitation(workspace.id)

  if (invitations.isPending) {
    return <RowsSkeleton label="Loading invitations" rows={1} />
  }
  return (
    <Panel title="Open invitations" flush>
      <div className="border-t">
        {!invitations.data ? (
          <ErrorState
            error={invitations.error}
            onRetry={invitations.refetch}
            what="the invitations"
            className="py-10"
          />
        ) : invitations.data.length === 0 ? (
          <EmptyState
            icon={MailPlusIcon}
            title="No open invitations"
            description="An invitation works once and expires after 7 days."
            className="py-10"
          />
        ) : (
          <ul className="divide-y">
            {invitations.data.map(({ id, role, createdAt, expiresAt }) => (
              <li key={id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="flex-1 text-sm">
                  <p className="font-medium">{ROLE_LABELS[role]}</p>
                  <p className="text-muted-foreground">
                    Made {formatRelative(createdAt)}, expires{" "}
                    {formatRelative(expiresAt)}
                  </p>
                </div>
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="sm">
                      Cancel invitation
                    </Button>
                  }
                  title="Cancel this invitation?"
                  description="Its link stops working right away."
                  action="Cancel invitation"
                  onConfirm={async () => {
                    await cancel.mutateAsync(id)
                    toast.success("Invitation cancelled")
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  )
}

function RowsSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="divide-y rounded-xl border bg-card"
    >
      <div className="px-5 py-4">
        <Skeleton className="h-5 w-24" />
      </div>
      {Array.from({ length: rows }, (_, key) => (
        <div key={key} className="flex items-center gap-4 px-5 py-3.5">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-8 w-28" />
        </div>
      ))}
    </div>
  )
}
