import type {
  Environment,
  FindingStatus,
  Role,
  ScanProblem,
  ScanSchedule,
  ScanStatus,
  Severity,
  TrackedFinding,
} from "@/lib/api/types"
import { SEVERITIES } from "@/lib/api/types"

const dateTime = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
})
const dateOnly = new Intl.DateTimeFormat("en", { dateStyle: "medium" })
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

export const formatDateTime = (date: string) => dateTime.format(new Date(date))
export const formatDate = (date: string) => dateOnly.format(new Date(date))

const UNITS = [
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
] as const

/** Such as "3 hours ago" or "in 2 days". */
export function formatRelative(date: string): string {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return Math.abs(seconds) > 30 * 86_400
        ? formatDate(date)
        : relative.format(Math.trunc(seconds / size), unit)
    }
  }
  return seconds > 0 ? "in a moment" : "just now"
}

export function formatDuration(from: string, to: string): string {
  const seconds = Math.max(
    1,
    Math.round((new Date(to).getTime() - new Date(from).getTime()) / 1000)
  )
  return seconds < 60
    ? `${seconds} s`
    : `${Math.floor(seconds / 60)} min ${seconds % 60} s`
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`

export const hostOf = (url: string) =>
  URL.canParse(url) ? new URL(url).host : url

export const SEVERITY_LABELS: Record<Severity, string> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  INFO: "Info",
}

export const STATUS_LABELS: Record<FindingStatus, string> = {
  OPEN: "Open",
  ACKNOWLEDGED: "Acknowledged",
  ACCEPTED_RISK: "Accepted risk",
  FIXED: "Fixed",
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  MEMBER: "Member",
  VIEWER: "Viewer",
}

export const ENVIRONMENT_LABELS: Record<Environment, string> = {
  PRODUCTION: "Production",
  STAGING: "Staging",
  DEVELOPMENT: "Development",
}

export const SCHEDULE_LABELS: Record<ScanSchedule, string> = {
  OFF: "Off",
  DAILY: "Every day",
  WEEKLY: "Every week",
}

export const SCAN_STATUS_LABELS: Record<ScanStatus, string> = {
  QUEUED: "Waiting",
  RUNNING: "Running",
  COMPLETED: "Completed",
  FAILED: "Failed",
}

export const PROBLEM_LABELS: Record<ScanProblem, string> = {
  BLOCKED_ADDRESS: "Points to a private address",
  INVALID_CERTIFICATE: "Certificate is not valid",
  TIMEOUT: "Took too long to answer",
  TOO_LARGE: "Answer was too large",
  UNREACHABLE: "Could not connect",
  NOT_GET: "Skipped, scans only send GET",
  NEEDS_PATH_VALUE: "Skipped, needs a path value",
  LIMIT_REACHED: "Skipped, over 200 endpoints",
  HOST_NOT_VERIFIED: "Host is no longer verified",
  INTERNAL_ERROR: "Something went wrong on our side",
}

export const whereOf = ({ method, path }: { method: string; path: string }) =>
  path === "*" ? "Whole API" : `${method} ${path}`

/** The ones that still count for the score. */
export const isUnresolved = ({ status }: TrackedFinding) =>
  status === "OPEN" || status === "ACKNOWLEDGED"

export const bySeverity = (
  a: { severity: Severity },
  b: { severity: Severity }
) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity)

export function countBySeverity(findings: { severity: Severity }[]) {
  const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, INFO: 0 }
  for (const { severity } of findings) {
    counts[severity]++
  }
  return counts
}

export function describeScore(score: number) {
  if (score >= 90) return { label: "Strong", color: "var(--good)" }
  if (score >= 70) return { label: "Fair", color: "var(--medium)" }
  if (score >= 40) return { label: "Weak", color: "var(--high)" }
  return { label: "At risk", color: "var(--critical)" }
}
