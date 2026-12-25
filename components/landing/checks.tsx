"use client"

import * as React from "react"
import { AnimatePresence, motion, useInView } from "motion/react"

import { CHECKS } from "@/components/landing/checks-data"
import { SeverityLabel, SeverityMark } from "@/components/shared/marks"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { SEVERITY_LABELS } from "@/lib/format"
import { cn } from "@/lib/utils"

const NEXT_MS = 3200

/** Every check, next to the kind of answer that sets it off. */
export function Checks() {
  const ref = React.useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { amount: 0.3 })
  const reduced = useReducedMotion()
  const [index, setIndex] = React.useState(0)
  // Goes through the list by itself until the visitor picks one.
  const [isPicked, setIsPicked] = React.useState(false)
  const check = CHECKS[index]

  React.useEffect(() => {
    if (!isInView || isPicked || reduced) return
    const timer = setTimeout(
      () => setIndex((index + 1) % CHECKS.length),
      NEXT_MS
    )
    return () => clearTimeout(timer)
  }, [isInView, isPicked, reduced, index])

  const pick = (picked: number) => {
    setIsPicked(true)
    setIndex(picked)
  }

  return (
    <div
      ref={ref}
      className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14"
    >
      <div className="dark sticky top-4 z-10 overflow-hidden rounded-2xl border bg-[oklch(0.15_0.02_264)] text-foreground shadow-2xl shadow-primary/20 lg:top-[14svh] lg:order-last">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="flex h-80 flex-col sm:h-96"
          >
            <p className="border-b px-5 py-3.5 font-mono text-[13px] text-muted-foreground">
              {check.request}
            </p>
            <div className="relative flex-1 overflow-hidden py-4 font-mono text-xs leading-6 sm:text-[13px] sm:leading-7">
              {check.answer.map((line, row) => {
                const isBad = line.startsWith("!")
                return (
                  <motion.p
                    key={row}
                    className="relative px-5 break-all whitespace-pre-wrap"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: row * 0.05 }}
                  >
                    {isBad && (
                      <motion.span
                        aria-hidden
                        className="absolute inset-y-0 right-3 -left-4 origin-left rounded-r"
                        style={{
                          skewX: -18,
                          background: `color-mix(in oklab, var(--${check.severity.toLowerCase()}) 38%, transparent)`,
                        }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          delay: 0.35 + row * 0.08,
                          duration: 0.4,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    )}
                    <span className={cn("relative", !isBad && "opacity-65")}>
                      {(isBad ? line.slice(1) : line) || " "}
                    </span>
                  </motion.p>
                )
              })}
              {/* The beam that reads the answer. */}
              <motion.span
                aria-hidden
                className="absolute inset-x-0 h-16 bg-linear-to-b from-transparent to-primary/50"
                initial={{ top: "-25%", opacity: 1 }}
                animate={{ top: "100%", opacity: 0.4 }}
                transition={{ duration: 0.9, ease: "easeInOut" }}
              />
            </div>
            <motion.div
              className="border-t px-5 py-4"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <SeverityLabel severity={check.severity} />
              <p className="mt-1 text-sm">{check.advice}</p>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <ul>
        {CHECKS.map(({ severity, title }, item) => (
          <li key={title}>
            <button
              type="button"
              aria-pressed={item === index}
              onClick={() => pick(item)}
              onPointerEnter={(event) =>
                event.pointerType === "mouse" && pick(item)
              }
              className={cn(
                "relative flex w-full items-center gap-4 py-2.5 pr-3 pl-5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                item === index
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item === index && (
                <motion.span
                  layoutId="check-active"
                  aria-hidden
                  className="absolute inset-0 rounded-sm bg-primary/10"
                  style={{ skewX: -18 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <SeverityMark severity={severity} className="relative" />
              <span className="sr-only">{SEVERITY_LABELS[severity]}: </span>
              <span className="relative font-medium">{title}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
