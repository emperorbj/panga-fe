import type {
  FindingStatus,
  HttpMethod,
  ScanStatus,
  Severity,
} from "@/lib/api/types"
import {
  SCAN_STATUS_LABELS,
  SEVERITY_LABELS,
  STATUS_LABELS,
} from "@/lib/format"
import { cn } from "@/lib/utils"

const SEVERITY_CUTS: Record<Severity, { count: number; color: string }> = {
  CRITICAL: { count: 4, color: "bg-critical" },
  HIGH: { count: 3, color: "bg-high" },
  MEDIUM: { count: 2, color: "bg-medium" },
  LOW: { count: 1, color: "bg-low" },
  INFO: { count: 0, color: "bg-info" },
}

/** One to four cuts, so it also works without seeing the color. */
export function SeverityMark({
  severity,
  className,
}: {
  severity: Severity
  className?: string
}) {
  const { count, color } = SEVERITY_CUTS[severity]
  return (
    <span aria-hidden className={cn("inline-flex h-3.5 gap-[2px]", className)}>
      {[0, 1, 2, 3].map((index) => (
        <span
          key={index}
          className={cn(
            "w-[3px] -skew-x-[18deg] rounded-[1px]",
            index < count ? color : "bg-foreground/15"
          )}
        />
      ))}
    </span>
  )
}

export function SeverityLabel({ severity }: { severity: Severity }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <SeverityMark severity={severity} />
      {SEVERITY_LABELS[severity]}
    </span>
  )
}

const METHOD_COLORS: Partial<Record<HttpMethod, string>> = {
  GET: "text-link",
  POST: "text-good-ink",
  DELETE: "text-destructive",
}

export function Endpoint({
  method,
  path,
  className,
}: {
  method: HttpMethod
  path: string
  className?: string
}) {
  if (path === "*") {
    return (
      <span className={cn("text-sm text-muted-foreground", className)}>
        Whole API
      </span>
    )
  }
  return (
    <span className={cn("font-mono text-[13px] break-all", className)}>
      <span className={cn("mr-2 font-medium", METHOD_COLORS[method])}>
        {method}
      </span>
      {path}
    </span>
  )
}

const pill =
  "inline-flex h-5.5 w-fit items-center gap-1.5 rounded-full border px-2 text-xs font-medium whitespace-nowrap"

const FINDING_DOTS: Record<FindingStatus, string> = {
  OPEN: "bg-critical",
  ACKNOWLEDGED: "bg-medium",
  ACCEPTED_RISK: "bg-info",
  FIXED: "bg-good",
}

export function FindingStatusPill({ status }: { status: FindingStatus }) {
  return (
    <span className={pill}>
      <span className={cn("size-1.5 rounded-full", FINDING_DOTS[status])} />
      {STATUS_LABELS[status]}
    </span>
  )
}

const SCAN_DOTS: Record<ScanStatus, string> = {
  QUEUED: "bg-info animate-pulse",
  RUNNING: "bg-primary animate-pulse",
  COMPLETED: "bg-good",
  FAILED: "bg-critical",
}

export function ScanStatusPill({ status }: { status: ScanStatus }) {
  return (
    <span className={pill}>
      <span className={cn("size-1.5 rounded-full", SCAN_DOTS[status])} />
      {SCAN_STATUS_LABELS[status]}
    </span>
  )
}
