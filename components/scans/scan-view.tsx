"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CirclePlusIcon,
  RotateCcwIcon,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { AnimatedNumber, Blade, BladeLoader } from "@/components/brand/blade"
import { ApiCity } from "@/components/city/api-city"
import { isSkipped, scanBlocks } from "@/components/city/blocks"
import {
  Endpoint,
  ScanStatusPill,
  SeverityMark,
} from "@/components/shared/marks"
import { Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useApiParams } from "@/hooks/use-api-params"
import { isActive, useEndpoints, useScan } from "@/lib/api/queries"
import type { FindingChange, ScanDetails } from "@/lib/api/types"
import {
  formatDate,
  formatDateTime,
  formatDuration,
  plural,
  PROBLEM_LABELS,
  SEVERITY_LABELS,
} from "@/lib/format"
import { cn } from "@/lib/utils"

export function ScanView() {
  const { workspaceId, apiId, scanId } = useParams<{
    workspaceId: string
    apiId: string
    scanId: string
  }>()
  const scan = useScan(workspaceId, apiId, scanId)

  if (scan.isPending) {
    return (
      <div role="status" aria-label="Loading the scan" className="space-y-6">
        <Skeleton className="h-[34rem] w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }
  if (!scan.data) {
    return (
      <ErrorState error={scan.error} onRetry={scan.refetch} what="this scan" />
    )
  }

  const findingsUrl = `/w/${workspaceId}/apis/${apiId}/findings`
  return (
    <div className="space-y-6">
      <Summary scan={scan.data} />
      {!isActive(scan.data) && scan.data.status === "COMPLETED" && (
        <Changes scan={scan.data} findingsUrl={findingsUrl} />
      )}
      {scan.data.findings.length > 0 && <Findings scan={scan.data} />}
      {scan.data.results.length > 0 && <Results scan={scan.data} />}
    </div>
  )
}

function Summary({ scan }: { scan: ScanDetails }) {
  const facts = [
    ["Started", formatDateTime(scan.startedAt ?? scan.createdAt)],
    scan.startedAt &&
      scan.finishedAt && [
        "Took",
        formatDuration(scan.startedAt, scan.finishedAt),
      ],
    [
      "Started by",
      scan.trigger === "SCHEDULED" ? "The schedule" : "Someone in the team",
    ],
    scan.checkedEndpoints !== null && [
      "Endpoints that answered",
      `${scan.checkedEndpoints} of ${scan.totalEndpoints}`,
    ],
    scan.certificateExpiresAt && [
      "Certificate expires",
      formatDate(scan.certificateExpiresAt),
    ],
  ].filter((fact): fact is string[] => Boolean(fact))

  return (
    <Panel>
      <div className="flex items-start justify-between gap-6">
        <div aria-live="polite">
          <ScanStatusPill status={scan.status} />
          <h2 className="mt-3 text-xl font-semibold">
            {scan.status === "QUEUED"
              ? "Waiting for its turn"
              : scan.status === "RUNNING"
                ? scan.results.length === 0
                  ? "Checking the endpoints"
                  : `${plural(scan.results.length, "endpoint")} done so far`
                : scan.status === "FAILED"
                  ? "The scan could not finish"
                  : `${plural(scan.findings.length, "problem")} seen`}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isActive(scan)
              ? "You can leave this page. The scan goes on, and this page updates itself."
              : scan.problem
                ? PROBLEM_LABELS[scan.problem]
                : null}
          </p>
        </div>
        <AnimatePresence initial={false}>
          {scan.score !== null && (
            <motion.p
              className="font-heading text-7xl leading-none font-semibold tracking-tighter sm:text-8xl"
              initial={{ opacity: 0, scale: 2.4, skewX: -18 }}
              animate={{ opacity: 1, scale: 1, skewX: 0 }}
              transition={{ type: "spring", stiffness: 210, damping: 19 }}
            >
              <AnimatedNumber value={scan.score} />
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <Theatre scan={scan} />
      <div className="my-6">
        {isActive(scan) ? (
          <BladeLoader className="h-10" />
        ) : (
          scan.score !== null && <Blade score={scan.score} className="h-14" />
        )}
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

/** The scan as it happens. Blocks only change when an answer came in. */
function Theatre({ scan }: { scan: ScanDetails }) {
  const { workspaceId, apiId } = useApiParams()
  const endpoints = useEndpoints(workspaceId, apiId)
  const active = isActive(scan)
  const { results, findings } = scan

  // An old scan shows the endpoints of that time.
  const list = active ? endpoints.data : results
  const blocks = React.useMemo(
    () => scanBlocks(list ?? [], results, findings),
    [list, results, findings]
  )
  // Scans go through the list in order.
  const next =
    scan.status === "RUNNING"
      ? endpoints.data?.find(
          (endpoint) =>
            !isSkipped(endpoint) &&
            !results.some(
              ({ method, path }) =>
                method === endpoint.method && path === endpoint.path
            )
        )
      : undefined
  const nextId = next ? `${next.method} ${next.path}` : null
  const shown = React.useMemo(
    () =>
      blocks.map((block) =>
        block.id === nextId
          ? { ...block, state: "checking" as const, note: "Checking" }
          : block
      ),
    [blocks, nextId]
  )
  if (active && endpoints.isPending) {
    return <Skeleton className="mt-6 h-80 w-full rounded-lg sm:h-96" />
  }
  if (blocks.length === 0) return null

  return (
    <ApiCity
      blocks={shown}
      activeId={nextId}
      focusId={nextId}
      summary={`${results.length} of ${blocks.length} endpoints done`}
      className="mt-4 h-80 sm:h-[26rem]"
    />
  )
}

const CHANGES: Record<
  FindingChange,
  { label: string; icon: React.ElementType; color: string }
> = {
  NEW: { label: "New", icon: CirclePlusIcon, color: "text-critical" },
  REOPENED: { label: "Back again", icon: RotateCcwIcon, color: "text-high" },
  FIXED: { label: "Fixed", icon: CircleCheckIcon, color: "text-good-ink" },
}

function Changes({
  scan,
  findingsUrl,
}: {
  scan: ScanDetails
  findingsUrl: string
}) {
  if (scan.changes.length === 0) {
    return (
      <Panel title="What changed">
        <p className="text-sm text-muted-foreground">
          Nothing is new, fixed or back since the scan before.
        </p>
      </Panel>
    )
  }
  return (
    <Panel title="What changed" description="Since the scan before" flush>
      <ul className="divide-y border-t">
        {scan.changes.map((change) => {
          const { label, icon: Icon, color } = CHANGES[change.change]
          return (
            <li key={change.findingId}>
              <Link
                href={`${findingsUrl}?finding=${change.findingId}`}
                className="flex items-center gap-4 px-5 py-3.5 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted"
              >
                <span className="flex w-24 shrink-0 items-center gap-2 text-sm">
                  <Icon className={cn("size-4", color)} />
                  {label}
                </span>
                <SeverityMark severity={change.severity} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {change.title}
                  </span>
                  <Endpoint
                    method={change.method}
                    path={change.path}
                    className="text-muted-foreground"
                  />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Findings({ scan }: { scan: ScanDetails }) {
  return (
    <Panel title="Everything this scan saw" flush>
      <ul className="divide-y border-t">
        {scan.findings.map((finding) => (
          <li
            key={`${finding.rule} ${finding.method} ${finding.path}`}
            className="flex gap-4 px-5 py-3.5"
          >
            <SeverityMark severity={finding.severity} className="mt-1" />
            <span className="sr-only">{SEVERITY_LABELS[finding.severity]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{finding.title}</p>
              <Endpoint
                method={finding.method}
                path={finding.path}
                className="text-muted-foreground"
              />
              <p className="mt-1 text-sm break-words text-muted-foreground">
                {finding.evidence}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Results({ scan }: { scan: ScanDetails }) {
  const answered = scan.results.some(({ statusCode }) => statusCode !== null)
  return (
    <Panel
      title="Endpoints"
      description="What each one answered, or why it was skipped"
      flush
    >
      {!answered && !isActive(scan) && (
        <EmptyState
          icon={CircleAlertIcon}
          title="No endpoint answered"
          description="Check that your API is online, then scan again."
          className="border-t py-8"
        />
      )}
      <Table>
        <TableHeader className="border-t">
          <TableRow>
            <TableHead className="pl-5">Endpoint</TableHead>
            <TableHead>Answer</TableHead>
            <TableHead className="pr-5 text-right">Time</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scan.results.map((result) => (
            <TableRow key={`${result.method} ${result.path}`}>
              <TableCell className="max-w-md py-2.5 pl-5 whitespace-normal">
                <Endpoint method={result.method} path={result.path} />
              </TableCell>
              <TableCell className="whitespace-normal">
                {result.statusCode !== null ? (
                  <span
                    className={cn(
                      "font-mono text-[13px]",
                      result.statusCode >= 500 && "text-destructive"
                    )}
                  >
                    {result.statusCode}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    {result.problem ? PROBLEM_LABELS[result.problem] : "–"}
                  </span>
                )}
              </TableCell>
              <TableCell className="pr-5 text-right tabular-nums">
                {result.latencyMs === null ? "–" : `${result.latencyMs} ms`}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  )
}
