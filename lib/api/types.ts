// The shapes that the panga API sends. Dates arrive as ISO text.

export type Role = "OWNER" | "MEMBER" | "VIEWER"
export type Environment = "PRODUCTION" | "STAGING" | "DEVELOPMENT"
export type CredentialType = "BEARER" | "API_KEY"
export type ScanSchedule = "OFF" | "DAILY" | "WEEKLY"
export type ScanStatus = "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED"
export type FindingStatus = "OPEN" | "ACKNOWLEDGED" | "ACCEPTED_RISK" | "FIXED"
export type UserFindingStatus = Exclude<FindingStatus, "FIXED">
export type FindingChange = "NEW" | "FIXED" | "REOPENED"
export type HttpMethod =
  "GET" | "PUT" | "POST" | "DELETE" | "OPTIONS" | "HEAD" | "PATCH" | "TRACE"

/** From most to least serious. */
export const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"] as const
export type Severity = (typeof SEVERITIES)[number]

export type ScanProblem =
  | "BLOCKED_ADDRESS"
  | "INVALID_CERTIFICATE"
  | "TIMEOUT"
  | "TOO_LARGE"
  | "UNREACHABLE"
  | "NOT_GET"
  | "NEEDS_PATH_VALUE"
  | "LIMIT_REACHED"
  | "HOST_NOT_VERIFIED"
  | "INTERNAL_ERROR"

export interface MyWorkspace {
  id: string
  name: string
  role: Role
}

export interface Me {
  id: string
  email: string
  emailConfirmed: boolean
  createdAt: string
  twoFactorEnabled: boolean
  workspaces: MyWorkspace[]
}

export interface WorkspaceMember {
  userId: string
  email: string
  role: Role
  joinedAt: string
}

export interface WorkspaceDetails {
  id: string
  name: string
  createdAt: string
  members: WorkspaceMember[]
}

export interface Invitation {
  id: string
  role: Role
  createdAt: string
  expiresAt: string
}

export interface CreatedInvitation extends Invitation {
  token: string
  emailSent: boolean
}

export interface AuditEntry {
  id: string
  action: string
  actor: { id: string; email: string } | null
  targetId: string
  details: Record<string, unknown> | null
  createdAt: string
}

export interface AuditPage {
  entries: AuditEntry[]
  nextCursor: string | null
}

export interface Api {
  id: string
  name: string
  baseUrl: string
  environment: Environment
  credentialType: CredentialType | null
  credentialHeader: string | null
  schedule: ScanSchedule
  nextScanAt: string | null
  createdAt: string
}

export interface Verification {
  host: string
  fileUrl: string
  code: string
  verifiedAt: string | null
}

export interface EndpointSummary {
  method: HttpMethod
  path: string
  requiresAuth: boolean
}

export interface Endpoint extends EndpointSummary {
  id: string
  pathValues: Record<string, string> | null
}

export interface EndpointChanges {
  added: EndpointSummary[]
  removed: EndpointSummary[]
  changed: EndpointSummary[]
}

export interface Finding {
  rule: string
  severity: Severity
  title: string
  method: HttpMethod
  path: string
  evidence: string
  advice: string
  owasp: string
}

export interface TrackedFinding extends Finding {
  id: string
  status: FindingStatus
  statusReason: string | null
  firstSeenAt: string
  lastSeenAt: string
}

export interface Scan {
  id: string
  trigger: "MANUAL" | "SCHEDULED"
  status: ScanStatus
  problem: ScanProblem | null
  certificateExpiresAt: string | null
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
  score: number | null
  checkedEndpoints: number | null
  totalEndpoints: number | null
}

export interface ScanChange extends Pick<
  Finding,
  "rule" | "severity" | "title" | "method" | "path"
> {
  change: FindingChange
  findingId: string
}

export interface ScanResult {
  method: HttpMethod
  path: string
  statusCode: number | null
  latencyMs: number | null
  problem: ScanProblem | null
}

export interface ScanDetails extends Scan {
  changes: ScanChange[]
  findings: Finding[]
  results: ScanResult[]
}

export interface ScorePoint {
  scanId: string
  score: number
  checkedEndpoints: number
  totalEndpoints: number
  finishedAt: string
}

export interface Score {
  score: number | null
  /** Newest first. */
  trend: ScorePoint[]
}
