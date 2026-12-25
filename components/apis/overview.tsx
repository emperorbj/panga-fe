"use client"

import Link from "next/link"
import { useQueries } from "@tanstack/react-query"
import { ChevronRightIcon, PlusIcon, RadarIcon } from "lucide-react"
import { motion } from "motion/react"

import { AnimatedNumber, Blade } from "@/components/brand/blade"
import { LiveCity } from "@/components/city/live-city"
import { Endpoint, SeverityMark } from "@/components/shared/marks"
import { PageHeader, Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { findingsQuery, scoreQuery, useApis } from "@/lib/api/queries"
import {
  SEVERITIES,
  type Api,
  type Score,
  type TrackedFinding,
} from "@/lib/api/types"
import {
  bySeverity,
  countBySeverity,
  ENVIRONMENT_LABELS,
  formatRelative,
  hostOf,
  isUnresolved,
  plural,
  SCHEDULE_LABELS,
  SEVERITY_LABELS,
} from "@/lib/format"
import { cn } from "@/lib/utils"

const FIX_FIRST = 5

export function Overview() {
  const { workspace, canEdit, openAddApi } = useWorkspace()
  const apis = useApis(workspace.id)
  const list = apis.data ?? []
  const scores = useQueries({
    queries: list.map(({ id }) => scoreQuery(workspace.id, id)),
  })
  const findings = useQueries({
    queries: list.map(({ id }) => findingsQuery(workspace.id, id)),
  })

  if (apis.isPending) {
    return <OverviewSkeleton />
  }
  if (!apis.data) {
    return (
      <ErrorState error={apis.error} onRetry={apis.refetch} what="your APIs" />
    )
  }

  const addButton = canEdit && (
    <Button onClick={openAddApi}>
      <PlusIcon /> Add an API
    </Button>
  )
  if (list.length === 0) {
    return (
      <EmptyState
        icon={RadarIcon}
        title="Add your first API"
        description={
          canEdit
            ? "Give panga an https address. You prove that you own it, import its OpenAPI file, and get a score within minutes."
            : "When someone in this workspace adds an API, its score and findings show up here."
        }
        className="min-h-[60vh]"
      >
        {addButton}
      </EmptyState>
    )
  }

  const unresolved = list.flatMap((api, index) =>
    (findings[index].data ?? [])
      .filter(isUnresolved)
      .map((finding) => ({ api, finding }))
  )
  const isLoading = findings.some((query) => query.isPending)
  const failed = findings.filter((query) => query.isError && !query.data)
  const wasScanned = scores.some((query) => query.data?.score != null)
  const weakest = list
    .map((api, index) => ({ api, score: scores[index].data?.score ?? null }))
    .filter(({ score }) => score !== null)
    .sort((a, b) => a.score! - b.score!)
    .at(0)?.api
  const counts = countBySeverity(unresolved.map(({ finding }) => finding))
  const urgent = counts.CRITICAL + counts.HIGH

  return (
    <div className="space-y-8">
      <PageHeader
        title={
          isLoading ? (
            <Skeleton className="h-9 w-72 max-w-full" />
          ) : failed.length > 0 ? (
            workspace.name
          ) : urgent > 0 ? (
            `${plural(urgent, "serious finding")} to fix`
          ) : wasScanned ? (
            "Nothing serious is open"
          ) : (
            "Ready for a first scan"
          )
        }
        description={`${plural(list.length, "API")} in ${workspace.name}`}
      >
        {addButton}
      </PageHeader>

      {failed.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm"
        >
          The findings of {plural(failed.length, "API")} could not be loaded, so
          these counts are too low.
          <Button
            size="sm"
            variant="outline"
            onClick={() => failed.forEach((query) => query.refetch())}
          >
            Try again
          </Button>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-5">
        {SEVERITIES.map((severity) => (
          <div
            key={severity}
            className="flex flex-col gap-3 bg-card p-4 last:col-span-2 sm:p-5 sm:last:col-span-1"
          >
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <SeverityMark severity={severity} />
              {SEVERITY_LABELS[severity]}
            </dt>
            <dd className="font-heading text-4xl font-semibold tabular-nums">
              {isLoading ? (
                <Skeleton className="h-10 w-12" />
              ) : (
                <AnimatedNumber value={counts[severity]} />
              )}
            </dd>
          </div>
        ))}
      </dl>

      {(weakest || unresolved.length > 0) && (
        <div
          className={cn(
            "grid items-start gap-6",
            unresolved.length > 0 && "xl:grid-cols-2"
          )}
        >
          {weakest && (
            <Panel
              title={weakest.name}
              description="Your lowest score. Every block is an endpoint, and the tall ones have an open finding."
              action={
                <Link
                  href={`/w/${workspace.id}/apis/${weakest.id}`}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  Open <ChevronRightIcon />
                </Link>
              }
            >
              <LiveCity
                key={weakest.id}
                workspaceId={workspace.id}
                apiId={weakest.id}
                className="h-72 w-full sm:h-96"
              />
            </Panel>
          )}

          {unresolved.length > 0 && (
            <Panel
              title="Fix these first"
              description="The most serious findings across your APIs"
              flush
            >
              <ul className="divide-y border-t">
                {unresolved
                  .sort((a, b) => bySeverity(a.finding, b.finding))
                  .slice(0, FIX_FIRST)
                  .map(({ api, finding }) => (
                    <li key={finding.id}>
                      <Link
                        href={`/w/${workspace.id}/apis/${api.id}/findings?finding=${finding.id}`}
                        className="group flex items-center gap-4 px-5 py-3.5 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted"
                      >
                        <SeverityMark severity={finding.severity} />
                        <span className="sr-only">
                          {SEVERITY_LABELS[finding.severity]}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{finding.title}</p>
                          <Endpoint
                            method={finding.method}
                            path={finding.path}
                            className="text-muted-foreground"
                          />
                        </div>
                        <span className="hidden text-sm text-muted-foreground sm:block">
                          {api.name}
                        </span>
                        <Chevron />
                      </Link>
                    </li>
                  ))}
              </ul>
            </Panel>
          )}
        </div>
      )}

      <Panel title="APIs" flush>
        <ul className="divide-y border-t">
          {list.map((api, index) => (
            <motion.li
              key={api.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index, 10) * 0.03 }}
            >
              <ApiRow
                api={api}
                href={`/w/${workspace.id}/apis/${api.id}`}
                score={scores[index]}
                findings={findings[index].data}
              />
            </motion.li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

const Chevron = () => (
  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
)

function ApiRow({
  api,
  href,
  score,
  findings,
}: {
  api: Api
  href: string
  score: { data?: Score; isPending: boolean; isError: boolean }
  findings?: TrackedFinding[]
}) {
  const open = findings?.filter(isUnresolved).length
  const latest = score.data?.trend[0]
  return (
    <Link
      href={href}
      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 px-5 py-4 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_9rem_auto]"
    >
      <div className="min-w-0">
        <p className="truncate font-medium">{api.name}</p>
        <p className="truncate font-mono text-[13px] text-muted-foreground">
          {hostOf(api.baseUrl)}
        </p>
      </div>
      <div className="col-span-2 row-start-2 flex items-center gap-4 md:col-span-1 md:row-start-auto">
        {score.isPending ? (
          <Skeleton className="h-6 w-full" />
        ) : score.isError && !score.data ? (
          <span className="text-sm text-destructive">Score not loaded</span>
        ) : (
          <>
            <Blade
              score={score.data?.score ?? null}
              cuts={28}
              className="h-6"
            />
            <span className="w-9 text-right font-heading text-xl font-semibold tabular-nums">
              {score.data?.score ?? "–"}
            </span>
          </>
        )}
      </div>
      <div className="hidden text-sm md:block">
        {latest && <p>{open === undefined ? "–" : `${open} open`}</p>}
        <p className="text-muted-foreground">
          {latest ? formatRelative(latest.finishedAt) : "Not scanned yet"}
        </p>
      </div>
      <div className="col-start-2 row-start-1 flex items-center gap-3 md:col-start-auto md:row-start-auto">
        <span className="hidden w-24 text-right text-sm text-muted-foreground lg:block">
          {api.schedule === "OFF"
            ? ENVIRONMENT_LABELS[api.environment]
            : SCHEDULE_LABELS[api.schedule]}
        </span>
        <Chevron />
      </div>
    </Link>
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading your APIs">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-5">
        {SEVERITIES.map((severity) => (
          <div
            key={severity}
            className="space-y-3 bg-card p-4 last:col-span-2 sm:p-5 sm:last:col-span-1"
          >
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-10 w-12" />
          </div>
        ))}
      </div>
      <div className="divide-y rounded-xl border bg-card">
        <div className="px-5 py-4">
          <Skeleton className="h-5 w-16" />
        </div>
        {[0, 1, 2].map((key) => (
          <div key={key} className="flex items-center gap-6 px-5 py-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-44 max-w-full" />
            </div>
            <Skeleton className="hidden h-6 flex-1 md:block" />
            <Skeleton className="h-8 w-24" />
          </div>
        ))}
      </div>
    </div>
  )
}
