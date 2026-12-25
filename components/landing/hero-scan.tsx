"use client"

import * as React from "react"
import { CheckIcon, PauseIcon, PlayIcon, RotateCcwIcon } from "lucide-react"
import { AnimatePresence, motion, useInView } from "motion/react"

import { AnimatedNumber, Blade } from "@/components/brand/blade"
import { ApiCity } from "@/components/city/api-city"
import { DEMO_ENDPOINTS, DEMO_FINDINGS } from "@/components/landing/demo-api"
import { useDemoScan } from "@/components/landing/use-demo-scan"
import { SeverityMark } from "@/components/shared/marks"
import { Button } from "@/components/ui/button"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { describeScore, SEVERITY_LABELS } from "@/lib/format"
import { cn } from "@/lib/utils"

/** An example scan that visitors can take part in: fix a hole, gain points. */
export function HeroScan() {
  const ref = React.useRef<HTMLElement>(null)
  const isInView = useInView(ref, { amount: 0.2 })
  const reduced = useReducedMotion()
  const [isPaused, setIsPaused] = React.useState(false)
  const scan = useDemoScan(isInView && !isPaused)
  const lastFound = scan.found.findLast(({ id }) => !scan.fixed.includes(id))

  return (
    <figure ref={ref} className="relative min-w-0">
      <div className="relative">
        <ApiCity
          blocks={scan.blocks}
          activeId={scan.activeId}
          focusId={scan.activeId ?? lastFound?.id}
          onPick={scan.fix}
          summary="An example API drawn as a city. Each block is an endpoint, and blocks with a security problem stand out in red and yellow."
          className="h-80 sm:h-[26rem] lg:h-[min(31rem,56svh)]"
        />
        <div className="pointer-events-none absolute top-0 right-0 text-right">
          <p className="font-heading text-6xl leading-none font-semibold tracking-tighter sm:text-7xl">
            <AnimatedNumber value={scan.score} />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {describeScore(scan.score).label}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-card/70 p-2 backdrop-blur-xl">
        <div className="flex items-center gap-4 px-3 pt-2 pb-3">
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            {scan.isScanning
              ? `Checking ${scan.checked + 1} of ${DEMO_ENDPOINTS.length} endpoints`
              : scan.isDone
                ? "All holes closed"
                : "Your turn: fix a hole"}
          </p>
          <Blade score={scan.score} cuts={24} className="h-4 w-20 sm:w-44" />
          {!reduced && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={isPaused ? "Play the example" : "Pause the example"}
              onClick={() => setIsPaused(!isPaused)}
            >
              {isPaused ? <PlayIcon /> : <PauseIcon />}
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Start the example again"
            onClick={scan.again}
          >
            <RotateCcwIcon />
          </Button>
        </div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {DEMO_FINDINGS.map((finding) => {
            const isFound = scan.found.includes(finding)
            const isFixed = scan.fixed.includes(finding.id)
            return (
              <li key={finding.id} className="h-14">
                <AnimatePresence initial={false}>
                  {isFound && (
                    <motion.button
                      type="button"
                      disabled={isFixed}
                      onClick={() => scan.fix(finding.id)}
                      initial={{ opacity: 0, x: 40, skewX: -18 }}
                      animate={{ opacity: 1, x: 0, skewX: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      transition={{
                        type: "spring",
                        stiffness: 260,
                        damping: 22,
                      }}
                      className="group flex size-full items-center gap-3 rounded-xl bg-foreground/5 px-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:hover:bg-foreground/10"
                    >
                      {isFixed ? (
                        <CheckIcon className="size-4 shrink-0 text-good-ink" />
                      ) : (
                        <SeverityMark severity={finding.severity} />
                      )}
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-[13px] font-medium",
                            isFixed && "text-muted-foreground line-through"
                          )}
                        >
                          <span className="sr-only">
                            {SEVERITY_LABELS[finding.severity]}:{" "}
                          </span>
                          {finding.title}
                        </span>
                        <span className="block font-mono text-xs text-muted-foreground">
                          {finding.path}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "text-xs font-medium tabular-nums",
                          isFixed ? "text-good-ink" : "text-link"
                        )}
                      >
                        {isFixed ? `+${finding.cost}` : "Fix"}
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
      <figcaption className="mt-3 text-center text-[13px] text-muted-foreground">
        A made-up API. Real scans are slower on purpose.
      </figcaption>
    </figure>
  )
}
