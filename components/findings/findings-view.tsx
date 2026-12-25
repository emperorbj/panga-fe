"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  BugIcon,
  ChevronDownIcon,
  DownloadIcon,
  FilterXIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { FindingSheet } from "@/components/findings/finding-sheet"
import { LabelSelect } from "@/components/shared/form"
import {
  Endpoint,
  FindingStatusPill,
  SeverityMark,
} from "@/components/shared/marks"
import { Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useApiParams } from "@/hooks/use-api-params"
import {
  findingsQuery,
  scoreQuery,
  useExportFindings,
  type ExportFormat,
} from "@/lib/api/queries"
import type { FindingStatus, Severity } from "@/lib/api/types"
import {
  formatRelative,
  isUnresolved,
  SEVERITY_LABELS,
  STATUS_LABELS,
  whereOf,
} from "@/lib/format"
import { cn } from "@/lib/utils"

type StatusFilter = "TODO" | "ACCEPTED_RISK" | "FIXED" | "ALL"

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "TODO", label: "To do" },
  { id: "ACCEPTED_RISK", label: STATUS_LABELS.ACCEPTED_RISK },
  { id: "FIXED", label: STATUS_LABELS.FIXED },
  { id: "ALL", label: "All" },
]

const isIn = (status: FindingStatus, filter: StatusFilter) =>
  filter === "ALL" ||
  (filter === "TODO"
    ? status === "OPEN" || status === "ACKNOWLEDGED"
    : status === filter)

export function FindingsView() {
  const { workspaceId, apiId } = useApiParams()
  const router = useRouter()
  const pathname = usePathname()
  const openId = useSearchParams().get("finding")
  const findings = useQuery(findingsQuery(workspaceId, apiId))
  const score = useQuery(scoreQuery(workspaceId, apiId))
  const [status, setStatus] = React.useState<StatusFilter>("TODO")
  const [severity, setSeverity] = React.useState<Severity | "ALL">("ALL")
  const [search, setSearch] = React.useState("")

  if (findings.isPending || score.isPending) {
    return <FindingsSkeleton />
  }
  if (!findings.data) {
    return (
      <ErrorState
        error={findings.error}
        onRetry={findings.refetch}
        what="the findings"
      />
    )
  }
  if (findings.data.length === 0) {
    const wasScanned = score.data?.score != null
    return (
      <EmptyState
        icon={wasScanned ? ShieldCheckIcon : BugIcon}
        title={wasScanned ? "Nothing found" : "No findings yet"}
        description={
          wasScanned
            ? "The scans found none of the mistakes that panga knows."
            : "Findings show up here after the first scan."
        }
      />
    )
  }

  const setOpenId = (id: string | null) =>
    router.replace(id ? `${pathname}?finding=${id}` : pathname, {
      scroll: false,
    })

  const term = search.trim().toLowerCase()
  const matches = findings.data.filter(
    (finding) =>
      isIn(finding.status, status) &&
      (severity === "ALL" || finding.severity === severity) &&
      `${finding.title} ${whereOf(finding)}`.toLowerCase().includes(term)
  )
  const isFiltered = severity !== "ALL" || term !== ""
  const isDone =
    status === "TODO" && !isFiltered && !findings.data.some(isUnresolved)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="group"
          aria-label="Status"
          className="no-scrollbar flex max-w-full overflow-x-auto rounded-lg bg-muted p-0.5"
        >
          {STATUS_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={status === id}
              onClick={() => setStatus(id)}
              className={cn(
                "relative rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                status === id && "text-foreground"
              )}
            >
              {status === id && (
                <motion.span
                  layoutId="finding-status"
                  className="absolute inset-0 rounded-md bg-background shadow-xs dark:bg-input"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                />
              )}
              <span className="relative">
                {label}{" "}
                <span className="font-normal text-muted-foreground tabular-nums">
                  {findings.data.filter((item) => isIn(item.status, id)).length}
                </span>
              </span>
            </button>
          ))}
        </div>
        <LabelSelect
          aria-label="Severity"
          value={severity}
          onChange={setSeverity}
          labels={{ ALL: "Every severity", ...SEVERITY_LABELS }}
        />
        <InputGroup className="w-full sm:w-56">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search findings"
            placeholder="Search findings"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
        <div className="sm:ml-auto">
          <ExportMenu />
        </div>
      </div>

      <Panel flush>
        {matches.length === 0 ? (
          <EmptyState
            icon={isDone ? ShieldCheckIcon : FilterXIcon}
            title={isDone ? "All done" : "No finding matches"}
            description={
              isDone
                ? "Everything is fixed or accepted. The next scan checks it again."
                : "Try another status, severity or search."
            }
          >
            {isFiltered && (
              <Button
                variant="outline"
                onClick={() => {
                  setSeverity("ALL")
                  setSearch("")
                }}
              >
                Clear filters
              </Button>
            )}
          </EmptyState>
        ) : (
          <ul className="divide-y">
            <AnimatePresence initial={false} mode="popLayout">
              {matches.map((finding) => (
                <motion.li
                  key={finding.id}
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(finding.id)}
                    className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3.5 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted"
                  >
                    <SeverityMark severity={finding.severity} />
                    <span className="min-w-0">
                      <span className="sr-only">
                        {SEVERITY_LABELS[finding.severity]}:{" "}
                      </span>
                      <span className="block text-sm font-medium">
                        {finding.title}
                      </span>
                      <Endpoint
                        method={finding.method}
                        path={finding.path}
                        className="text-muted-foreground"
                      />
                    </span>
                    <span className="flex items-center gap-4">
                      <span className="hidden text-sm text-muted-foreground md:block">
                        Seen {formatRelative(finding.lastSeenAt)}
                      </span>
                      <FindingStatusPill status={finding.status} />
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </Panel>
      <FindingSheet
        finding={findings.data.find(({ id }) => id === openId) ?? null}
        onClose={() => setOpenId(null)}
      />
    </div>
  )
}

const FORMATS: Record<ExportFormat, string> = {
  html: "HTML report",
  csv: "CSV for a spreadsheet",
  json: "JSON",
}

function ExportMenu() {
  const { workspaceId, apiId } = useApiParams()
  const download = useExportFindings(workspaceId, apiId)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" disabled={download.isPending} />}
      >
        {download.isPending ? <Spinner /> : <DownloadIcon />}
        Download all <ChevronDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {(Object.entries(FORMATS) as [ExportFormat, string][]).map(
          ([format, label]) => (
            <DropdownMenuItem
              key={format}
              onClick={() => download.mutate(format)}
            >
              {label}
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function FindingsSkeleton() {
  return (
    <div role="status" aria-label="Loading findings" className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-8 w-80 max-w-full" />
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-8 w-56" />
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {[55, 40, 62, 48, 58].map((width, index) => (
          <div key={index} className="flex items-center gap-4 px-5 py-3.5">
            <Skeleton className="h-3.5 w-5" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4" style={{ width: `${width}%` }} />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-5.5 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
