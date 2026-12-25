"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CheckIcon, PlayIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { CredentialForm } from "@/components/apis/credential-form"
import { ImportEndpoints } from "@/components/apis/import-endpoints"
import { VerifyHost } from "@/components/apis/verify-host"
import { ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useApiParams } from "@/hooks/use-api-params"
import {
  isActive,
  useApi,
  useEndpoints,
  useScans,
  useStartScan,
  useVerification,
} from "@/lib/api/queries"
import { plural, PROBLEM_LABELS } from "@/lib/format"
import { cn } from "@/lib/utils"

type Step = "verify" | "import" | "credential" | "scan"

/** Leads a new API to its first score. */
export function SetupSteps() {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const router = useRouter()
  const api = useApi(workspaceId, apiId)
  const verification = useVerification(workspaceId, apiId)
  const endpoints = useEndpoints(workspaceId, apiId)
  const scans = useScans(workspaceId, apiId)
  const start = useStartScan(workspaceId, apiId)
  const [skippedCredential, setSkippedCredential] = React.useState(false)
  const [picked, setPicked] = React.useState<Step | null>(null)

  const queries = [api, verification, endpoints, scans]
  if (queries.some((query) => query.isPending)) {
    return (
      <div role="status" aria-label="Loading the setup" className="space-y-3">
        <Skeleton className="mb-6 h-8 w-72" />
        <Skeleton className="h-64 w-full rounded-xl" />
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    )
  }
  if (!api.data || !verification.data || !endpoints.data || !scans.data) {
    const failed = queries.find((query) => !query.data)!
    return (
      <ErrorState
        error={failed.error}
        onRetry={() =>
          queries.forEach((query) => !query.data && query.refetch())
        }
        what="the setup"
      />
    )
  }

  const isVerified = verification.data.verifiedAt !== null
  const hasEndpoints = endpoints.data.length > 0
  const hasCredential = api.data.credentialType !== null
  const needsLogin = endpoints.data.filter((item) => item.requiresAuth).length
  const latest = scans.data[0]

  const next: Step = !isVerified
    ? "verify"
    : !hasEndpoints
      ? "import"
      : needsLogin > 0 && !hasCredential && !skippedCredential
        ? "credential"
        : "scan"
  const open = picked ?? next

  const steps: {
    id: Step
    title: string
    done: boolean
    summary: string
    content: React.ReactNode
  }[] = [
    {
      id: "verify",
      title: "Prove that you own the host",
      done: isVerified,
      summary: isVerified
        ? `${verification.data.host} is verified`
        : `Put a code on ${verification.data.host}`,
      content: <VerifyHost />,
    },
    {
      id: "import",
      title: "Import your OpenAPI file",
      done: hasEndpoints,
      summary: hasEndpoints
        ? `${plural(endpoints.data.length, "endpoint")}, ${needsLogin} with a login`
        : "So panga knows which endpoints there are",
      content: <ImportEndpoints onDone={() => setPicked(null)} />,
    },
    {
      id: "credential",
      title: "Save a test key",
      done: hasCredential,
      summary: hasCredential
        ? "Saved and encrypted"
        : "Optional, for endpoints that need a login",
      content: (
        <div className="max-w-md">
          <p className="mb-5 text-sm text-muted-foreground">
            Panga compares the answers with this key, without a key and with a
            made-up one. Use a key for a test account.
          </p>
          <CredentialForm onDone={() => setPicked(null)} />
          {!hasCredential && canEdit && (
            <Button
              variant="link"
              className="mt-3 px-0 text-link"
              onClick={() => {
                setSkippedCredential(true)
                setPicked("scan")
              }}
            >
              Skip for now
            </Button>
          )}
        </div>
      ),
    },
    {
      id: "scan",
      title: "Run the first scan",
      done: false,
      summary: isActive(latest)
        ? "Running now"
        : "Takes a few minutes, at 2 requests per second",
      content: (
        <div className="space-y-4">
          {latest?.status === "FAILED" && (
            <p className="text-sm text-destructive">
              The last scan failed:{" "}
              {latest.problem
                ? PROBLEM_LABELS[latest.problem].toLowerCase()
                : "unknown reason"}
              .
            </p>
          )}
          {!isVerified || !hasEndpoints ? (
            <p className="text-sm text-muted-foreground">
              Finish the first two steps to run a scan.
            </p>
          ) : (
            <>
              <p className="max-w-lg text-sm text-muted-foreground">
                Panga only sends GET requests. The checks without a key can show
                up as failed logins in your logs.
              </p>
              {canEdit && (
                <Button
                  size="lg"
                  disabled={start.isPending || isActive(latest)}
                  onClick={() =>
                    start.mutate(undefined, {
                      onSuccess: (scan) =>
                        router.push(
                          `/w/${workspaceId}/apis/${apiId}/scans/${scan.id}`
                        ),
                    })
                  }
                >
                  {start.isPending || isActive(latest) ? (
                    <Spinner />
                  ) : (
                    <PlayIcon />
                  )}
                  Run first scan
                </Button>
              )}
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <h2 className="mb-1 text-xl font-semibold">Get your first score</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        {canEdit
          ? "Four short steps. You can leave and come back."
          : "Only owners and members can set up an API."}
      </p>
      <ol className="space-y-3">
        {steps.map(({ id, title, done, summary, content }, index) => {
          const isOpen = open === id
          return (
            <li
              key={id}
              className={cn(
                "overflow-hidden rounded-xl border bg-card transition-colors",
                isOpen && "border-primary/50"
              )}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`step-${id}`}
                onClick={() => setPicked(id)}
                className="flex w-full items-center gap-4 px-5 py-4 text-left outline-none focus-visible:bg-muted"
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-medium tabular-nums",
                    isOpen && "border-primary bg-primary text-white",
                    done &&
                      "border-transparent bg-good/15 text-good-ink dark:bg-good/20"
                  )}
                >
                  {done ? <CheckIcon className="size-4" /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{title}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {summary}
                  </span>
                </span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`step-${id}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t px-5 py-5 sm:pl-16">{content}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
