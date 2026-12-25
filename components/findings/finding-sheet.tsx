"use client"

import * as React from "react"
import { toast } from "sonner"

import { FormError, SubmitButton } from "@/components/shared/form"
import {
  Endpoint,
  FindingStatusPill,
  SeverityLabel,
} from "@/components/shared/marks"
import { useWorkspace } from "@/components/shell/workspace-context"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { useApiParams } from "@/hooks/use-api-params"
import { useUpdateFinding } from "@/lib/api/queries"
import type { TrackedFinding, UserFindingStatus } from "@/lib/api/types"
import { formatDateTime, STATUS_LABELS } from "@/lib/format"

export function FindingSheet({
  finding,
  onClose,
}: {
  finding: TrackedFinding | null
  onClose: () => void
}) {
  // Keeps the last one on screen while the panel slides away.
  const [shown, setShown] = React.useState(finding)
  if (finding && finding !== shown) {
    setShown(finding)
  }

  return (
    <Sheet open={finding !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {shown && <FindingDetails key={shown.id} finding={shown} />}
      </SheetContent>
    </Sheet>
  )
}

function FindingDetails({ finding }: { finding: TrackedFinding }) {
  const { canEdit } = useWorkspace()
  return (
    <>
      <SheetHeader className="gap-3 border-b p-6">
        <div className="flex items-center gap-4">
          <SeverityLabel severity={finding.severity} />
          <FindingStatusPill status={finding.status} />
        </div>
        <SheetTitle className="pr-8 text-2xl leading-tight font-semibold">
          {finding.title}
        </SheetTitle>
        <SheetDescription render={<div />}>
          <Endpoint method={finding.method} path={finding.path} />
        </SheetDescription>
      </SheetHeader>
      <div className="space-y-7 p-6">
        <section>
          <h3 className="mb-2 text-sm font-semibold">What we saw</h3>
          <p className="rounded-lg border bg-muted/50 px-3.5 py-3 font-mono text-[13px] break-words">
            {finding.evidence}
          </p>
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold">How to fix it</h3>
          <p className="text-base leading-relaxed">{finding.advice}</p>
        </section>
        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-y-2 text-sm">
          <dt className="text-muted-foreground">OWASP</dt>
          <dd>{finding.owasp}</dd>
          <dt className="text-muted-foreground">First seen</dt>
          <dd>{formatDateTime(finding.firstSeenAt)}</dd>
          <dt className="text-muted-foreground">Last seen</dt>
          <dd>{formatDateTime(finding.lastSeenAt)}</dd>
          {finding.statusReason && (
            <>
              <dt className="text-muted-foreground">Note</dt>
              <dd className="break-words">{finding.statusReason}</dd>
            </>
          )}
        </dl>
        {finding.status === "FIXED" ? (
          <p className="border-t pt-6 text-sm text-muted-foreground">
            A scan checked this and it is fixed. If it comes back, panga opens
            it again.
          </p>
        ) : (
          canEdit && <StatusForm finding={finding} status={finding.status} />
        )}
      </div>
    </>
  )
}

const CHOICES: { value: UserFindingStatus; text: string }[] = [
  { value: "OPEN", text: "Someone still has to look at it" },
  { value: "ACKNOWLEDGED", text: "We know, and will fix it" },
  {
    value: "ACCEPTED_RISK",
    text: "We leave it. It stops counting for the score",
  },
]

function StatusForm({
  finding,
  status: saved,
}: {
  finding: TrackedFinding
  status: UserFindingStatus
}) {
  const { workspaceId, apiId } = useApiParams()
  const update = useUpdateFinding(workspaceId, apiId)
  const [status, setStatus] = React.useState(saved)
  const [reason, setReason] = React.useState(finding.statusReason ?? "")
  const needsReason = status === "ACCEPTED_RISK"
  const isChanged =
    status !== saved || reason.trim() !== (finding.statusReason ?? "")

  return (
    <form
      className="border-t pt-6"
      onSubmit={(event) => {
        event.preventDefault()
        update.mutate(
          {
            findingId: finding.id,
            status,
            reason: reason.trim() || undefined,
          },
          {
            onSuccess: () =>
              toast.success(`Marked as ${STATUS_LABELS[status].toLowerCase()}`),
          }
        )
      }}
    >
      <h3 className="mb-3 text-sm font-semibold">What will you do?</h3>
      <FieldGroup>
        <RadioGroup
          aria-label="Status"
          value={status}
          onValueChange={(value) => setStatus(value as UserFindingStatus)}
        >
          {CHOICES.map(({ value, text }) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-data-checked:border-primary has-data-checked:bg-primary/5"
            >
              <RadioGroupItem value={value} className="mt-0.5" />
              <span className="text-sm">
                <span className="block font-medium">
                  {STATUS_LABELS[value]}
                </span>
                <span className="text-muted-foreground">{text}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
        <Field>
          <FieldLabel htmlFor="reason">
            {needsReason ? "Why is this fine?" : "Note (optional)"}
          </FieldLabel>
          <Textarea
            id="reason"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="This is our public support address"
          />
          {needsReason && (
            <FieldDescription>
              Your team sees this next to the finding.
            </FieldDescription>
          )}
        </Field>
        <FormError error={update.error} />
        <SubmitButton
          pending={update.isPending}
          disabled={!isChanged || (needsReason && !reason.trim())}
          className="w-fit"
        >
          Save
        </SubmitButton>
      </FieldGroup>
    </form>
  )
}
