"use client"

import Link from "next/link"
import { ChevronRightIcon, RadarIcon } from "lucide-react"

import { Blade, BladeLoader } from "@/components/brand/blade"
import { ScanStatusPill } from "@/components/shared/marks"
import { Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Skeleton } from "@/components/ui/skeleton"
import { useApiParams } from "@/hooks/use-api-params"
import { isActive, useScans } from "@/lib/api/queries"
import { formatDateTime, PROBLEM_LABELS } from "@/lib/format"

const row =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.2fr)_1rem]"

export function ScansView() {
  const { workspaceId, apiId } = useApiParams()
  const scans = useScans(workspaceId, apiId)

  if (scans.isPending) {
    return (
      <div
        role="status"
        aria-label="Loading scans"
        className="divide-y rounded-xl border bg-card"
      >
        {[0, 1, 2, 3, 4].map((key) => (
          <div key={key} className={row}>
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-5.5 w-24 rounded-full" />
            <Skeleton className="hidden h-6 md:block" />
          </div>
        ))}
      </div>
    )
  }
  if (!scans.data) {
    return (
      <ErrorState
        error={scans.error}
        onRetry={scans.refetch}
        what="the scans"
      />
    )
  }
  if (scans.data.length === 0) {
    return (
      <EmptyState
        icon={RadarIcon}
        title="No scans yet"
        description="Finish the setup on the overview, then run the first one."
      />
    )
  }

  return (
    <div className="space-y-3">
      <Panel flush>
        <ul className="divide-y">
          {scans.data.map((scan) => (
            <li key={scan.id}>
              <Link
                href={`/w/${workspaceId}/apis/${apiId}/scans/${scan.id}`}
                className={`${row} transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted`}
              >
                <div>
                  <p className="text-sm font-medium">
                    {formatDateTime(scan.createdAt)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {scan.problem
                      ? PROBLEM_LABELS[scan.problem]
                      : scan.checkedEndpoints !== null
                        ? `${scan.checkedEndpoints} of ${scan.totalEndpoints} endpoints`
                        : scan.trigger === "SCHEDULED"
                          ? "Scheduled"
                          : "Started by hand"}
                  </p>
                </div>
                <ScanStatusPill status={scan.status} />
                <div className="col-span-2 flex items-center gap-4 md:col-span-1">
                  {isActive(scan) ? (
                    <BladeLoader cuts={28} className="h-6" />
                  ) : (
                    scan.score !== null && (
                      <>
                        <Blade score={scan.score} cuts={28} className="h-6" />
                        <span className="w-9 text-right font-heading text-xl font-semibold tabular-nums">
                          {scan.score}
                        </span>
                      </>
                    )
                  )}
                </div>
                <ChevronRightIcon className="hidden size-4 text-muted-foreground md:block" />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
      {scans.data.length === 50 && (
        <p className="text-center text-sm text-muted-foreground">
          These are the latest 50 scans.
        </p>
      )}
    </div>
  )
}
