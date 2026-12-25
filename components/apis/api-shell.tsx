"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { ExternalLinkIcon, PlayIcon } from "lucide-react"
import { motion } from "motion/react"
import { toast } from "sonner"

import { ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useApiParams } from "@/hooks/use-api-params"
import {
  isActive,
  keys,
  useApi,
  useEndpoints,
  useScans,
  useStartScan,
  useVerification,
} from "@/lib/api/queries"
import { ENVIRONMENT_LABELS, PROBLEM_LABELS } from "@/lib/format"
import { cn } from "@/lib/utils"

const TABS = [
  { path: "", label: "Overview" },
  { path: "/findings", label: "Findings" },
  { path: "/endpoints", label: "Endpoints" },
  { path: "/scans", label: "Scans" },
  { path: "/settings", label: "Settings" },
]

export function ApiShell({ children }: { children: React.ReactNode }) {
  const { workspaceId, apiId } = useApiParams()
  const pathname = usePathname()
  const api = useApi(workspaceId, apiId)
  const base = `/w/${workspaceId}/apis/${apiId}`
  useScanNews()

  if (!api.data && api.isError) {
    return (
      <ErrorState error={api.error} onRetry={api.refetch} what="this API" />
    )
  }

  return (
    <div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        {api.data ? (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold break-words sm:text-3xl">
                {api.data.name}
              </h1>
              <Badge variant="outline">
                {ENVIRONMENT_LABELS[api.data.environment]}
              </Badge>
            </div>
            <a
              href={api.data.baseUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex max-w-full items-center gap-1.5 font-mono text-[13px] text-muted-foreground hover:text-foreground"
            >
              <span className="truncate">{api.data.baseUrl}</span>
              <ExternalLinkIcon className="size-3 shrink-0" />
            </a>
          </div>
        ) : (
          <div className="space-y-2.5">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-64" />
          </div>
        )}
        <ScanButton />
      </header>

      <nav
        aria-label="API pages"
        className="mt-6 mb-8 no-scrollbar flex gap-1 overflow-x-auto border-b"
      >
        {TABS.map(({ path, label }) => {
          const href = base + path
          const active = path ? pathname.startsWith(href) : pathname === href
          return (
            <Link
              key={path}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative px-3 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:underline",
                active && "text-foreground"
              )}
            >
              {label}
              {active && (
                <motion.span
                  layoutId="api-tab"
                  className="absolute inset-x-3 bottom-0 h-0.5 bg-primary"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                />
              )}
            </Link>
          )
        })}
      </nav>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </div>
  )
}

function ScanButton() {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const router = useRouter()
  const scans = useScans(workspaceId, apiId)
  const verification = useVerification(workspaceId, apiId)
  const endpoints = useEndpoints(workspaceId, apiId)
  const start = useStartScan(workspaceId, apiId)
  const base = `/w/${workspaceId}/apis/${apiId}`
  const latest = scans.data?.[0]

  if (scans.isPending || verification.isPending || endpoints.isPending) {
    return <Skeleton className="h-9 w-28" />
  }
  if (isActive(latest)) {
    return (
      <Link
        href={`${base}/scans/${latest!.id}`}
        className={buttonVariants({ variant: "outline", size: "lg" })}
      >
        <Spinner /> Scanning, view progress
      </Link>
    )
  }
  // The overview shows what is still missing.
  if (!canEdit || !verification.data?.verifiedAt || !endpoints.data?.length) {
    return null
  }
  return (
    <Button
      size="lg"
      disabled={start.isPending}
      onClick={() =>
        start.mutate(undefined, {
          onSuccess: (scan) => router.push(`${base}/scans/${scan.id}`),
        })
      }
    >
      {start.isPending ? <Spinner /> : <PlayIcon />} Run scan
    </Button>
  )
}

/** Says when a scan ends, and refreshes everything it changed. */
function useScanNews() {
  const { workspaceId, apiId } = useApiParams()
  const router = useRouter()
  const client = useQueryClient()
  const latest = useScans(workspaceId, apiId).data?.[0]
  const watching = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!latest) return
    if (isActive(latest)) {
      watching.current = latest.id
      return
    }
    if (watching.current !== latest.id) return
    watching.current = null

    void client.invalidateQueries({ queryKey: keys.api(apiId) })
    const action = {
      label: "View",
      onClick: () =>
        router.push(`/w/${workspaceId}/apis/${apiId}/scans/${latest.id}`),
    }
    if (latest.status === "COMPLETED") {
      toast.success(`Scan finished with a score of ${latest.score}`, { action })
    } else {
      toast.error("The scan failed", {
        description: latest.problem
          ? PROBLEM_LABELS[latest.problem]
          : undefined,
        action,
      })
    }
  }, [latest, client, router, workspaceId, apiId])
}
