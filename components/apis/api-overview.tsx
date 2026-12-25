"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRightIcon, ShieldCheckIcon } from "lucide-react"

import { ScoreTrend } from "@/components/apis/score-trend"
import { SetupSteps } from "@/components/apis/setup-steps"
import { AnimatedNumber, Blade } from "@/components/brand/blade"
import { LiveCity } from "@/components/city/live-city"
import { Endpoint, SeverityMark } from "@/components/shared/marks"
import { Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useApiParams } from "@/hooks/use-api-params"
import { findingsQuery, scoreQuery, useApi } from "@/lib/api/queries"
import { SEVERITIES } from "@/lib/api/types"
import {
  countBySeverity,
  describeScore,
  formatRelative,
  isUnresolved,
  SCHEDULE_LABELS,
  SEVERITY_LABELS,
} from "@/lib/format"

const SHOWN = 5

export function ApiOverview() {
  const { workspaceId, apiId } = useApiParams()
  const score = useQuery(scoreQuery(workspaceId, apiId))
  const findings = useQuery(findingsQuery(workspaceId, apiId))
  const api = useApi(workspaceId, apiId)
  const base = `/w/${workspaceId}/apis/${apiId}`

  if (score.isPending) {
    return <OverviewSkeleton />
  }
  if (!score.data) {
    return (
      <ErrorState
        error={score.error}
        onRetry={score.refetch}
        what="the score"
      />
    )
  }
  if (score.data.score === null) {
    return <SetupSteps />
  }

  const value = score.data.score
  const latest = score.data.trend[0]
  const unresolved = (findings.data ?? []).filter(isUnresolved)
  const counts = countBySeverity(unresolved)

  return (
    <div className="space-y-6">
      <section className="grid overflow-hidden rounded-xl border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col justify-between gap-8 p-6 sm:p-8">
          <div className="flex items-end justify-between gap-4">
            <p className="font-heading text-8xl leading-[0.8] font-semibold tracking-tighter">
              <AnimatedNumber value={value} />
            </p>
            <div className="text-right">
              <p className="font-heading text-xl font-semibold">
                {describeScore(value).label}
              </p>
              <p className="text-sm text-muted-foreground">
                {latest.checkedEndpoints} of {latest.totalEndpoints} endpoints
                checked
              </p>
            </div>
          </div>
          <Blade score={value} className="h-16" />
          <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Last scan</dt>
              <dd>{formatRelative(latest.finishedAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Scheduled scans</dt>
              <dd>
                {api.data ? (
                  <Link
                    href={`${base}/settings`}
                    className="underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
                  >
                    {SCHEDULE_LABELS[api.data.schedule]}
                  </Link>
                ) : (
                  <Skeleton className="h-5 w-16" />
                )}
              </dd>
            </div>
          </dl>
        </div>
        <div className="border-t p-6 sm:p-8 lg:border-t-0 lg:border-l">
          <h2 className="mb-4 text-base font-semibold">Score over time</h2>
          <ScoreTrend trend={score.data.trend} />
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel
          title="Your API right now"
          description="Every block is an endpoint. Tall, colored blocks have an open finding: click one to see it."
        >
          <LiveCity
            workspaceId={workspaceId}
            apiId={apiId}
            className="h-80 w-full sm:h-96"
          />
        </Panel>

        {findings.isPending ? (
          <Skeleton className="h-72 w-full rounded-xl" />
        ) : !findings.data ? (
          <Panel>
            <ErrorState
              error={findings.error}
              onRetry={findings.refetch}
              what="the findings"
            />
          </Panel>
        ) : unresolved.length === 0 ? (
          <Panel>
            <EmptyState
              icon={ShieldCheckIcon}
              title="No open findings"
              description="Panga found nothing that still needs work. It checks for common mistakes, so keep testing the rest yourself."
            />
          </Panel>
        ) : (
          <Panel
            title="Open findings"
            flush
            action={
              <Link
                href={`${base}/findings`}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                See all {unresolved.length} <ArrowRightIcon />
              </Link>
            }
          >
            <dl className="flex flex-wrap gap-x-6 gap-y-2 px-5 pb-4">
              {SEVERITIES.filter((severity) => counts[severity] > 0).map(
                (severity) => (
                  <div
                    key={severity}
                    className="flex items-center gap-2 text-sm"
                  >
                    <SeverityMark severity={severity} />
                    <dt className="text-muted-foreground">
                      {SEVERITY_LABELS[severity]}
                    </dt>
                    <dd className="font-medium tabular-nums">
                      {counts[severity]}
                    </dd>
                  </div>
                )
              )}
            </dl>
            <ul className="divide-y border-t">
              {unresolved.slice(0, SHOWN).map((finding) => (
                <li key={finding.id}>
                  <Link
                    href={`${base}/findings?finding=${finding.id}`}
                    className="flex items-center gap-4 px-5 py-3.5 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted"
                  >
                    <SeverityMark severity={finding.severity} />
                    <span className="min-w-0 flex-1 text-sm font-medium">
                      {finding.title}
                    </span>
                    <Endpoint
                      method={finding.method}
                      path={finding.path}
                      className="hidden text-muted-foreground sm:inline"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading the score">
      <div className="grid rounded-xl border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-8 p-6 sm:p-8">
          <div className="flex items-end justify-between">
            <Skeleton className="h-20 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="border-t p-6 sm:p-8 lg:border-t-0 lg:border-l">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mt-4 h-52 w-full" />
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-[29rem] w-full rounded-xl" />
        <Skeleton className="h-[29rem] w-full rounded-xl" />
      </div>
    </div>
  )
}
