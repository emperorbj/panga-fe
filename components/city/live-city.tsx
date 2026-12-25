"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"

import { ApiCity } from "@/components/city/api-city"
import { currentBlocks } from "@/components/city/blocks"
import { ErrorState } from "@/components/shared/states"
import { Skeleton } from "@/components/ui/skeleton"
import { findingsQuery, useEndpoints } from "@/lib/api/queries"
import { bySeverity, isUnresolved, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

/** One API as it is now. A click on a block opens its worst finding. */
export function LiveCity({
  workspaceId,
  apiId,
  className,
}: {
  workspaceId: string
  apiId: string
  className?: string
}) {
  const router = useRouter()
  const endpoints = useEndpoints(workspaceId, apiId)
  const findings = useQuery(findingsQuery(workspaceId, apiId))
  const open = React.useMemo(
    () => (findings.data ?? []).filter(isUnresolved).sort(bySeverity),
    [findings.data]
  )
  const blocks = React.useMemo(
    () => currentBlocks(endpoints.data ?? [], open),
    [endpoints.data, open]
  )

  if (endpoints.isPending || findings.isPending) {
    return <Skeleton className={cn("rounded-lg", className)} />
  }
  if (!endpoints.data || !findings.data) {
    const failed = endpoints.data ? findings : endpoints
    return (
      <ErrorState
        error={failed.error}
        onRetry={failed.refetch}
        what="the endpoints"
      />
    )
  }

  const hit = blocks.filter(({ state }) => state === "found").length
  return (
    <ApiCity
      blocks={blocks}
      summary={`${plural(blocks.length, "endpoint")}, ${hit} with an open finding`}
      onPick={(id) => {
        const worst = open.find(
          ({ method, path }) => `${method} ${path}` === id
        )
        if (worst) {
          router.push(
            `/w/${workspaceId}/apis/${apiId}/findings?finding=${worst.id}`
          )
        }
      }}
      className={className}
    />
  )
}
