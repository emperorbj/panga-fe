"use client"

import * as React from "react"
import { animate, motion, useReducedMotion } from "motion/react"

import { describeScore } from "@/lib/format"
import { cn } from "@/lib/utils"

/** A score from 0 to 100 as a row of cuts. Null means not scanned yet. */
export function Blade({
  score,
  cuts = 40,
  className,
}: {
  score: number | null
  cuts?: number
  className?: string
}) {
  const filled = score === null ? 0 : Math.round((score / 100) * cuts)
  const color = score === null ? undefined : describeScore(score).color

  return (
    <div
      role="img"
      aria-label={score === null ? "No score yet" : `Score ${score} of 100`}
      className={cn("flex h-10 w-full gap-[3px] px-1", className)}
    >
      {Array.from({ length: cuts }, (_, index) => (
        <span
          key={index}
          className="relative h-full min-w-0 flex-1 -skew-x-[18deg] overflow-hidden rounded-[1px] bg-foreground/10"
        >
          {index < filled && (
            <motion.span
              className="absolute inset-0 origin-bottom"
              style={{ background: color }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{
                delay: (index / cuts) * 0.5,
                duration: 0.35,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          )}
        </span>
      ))}
    </div>
  )
}

/** The same cuts, with a light running through them while a scan is busy. */
export function BladeLoader({
  cuts = 40,
  className,
}: {
  cuts?: number
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={cn("flex h-10 w-full gap-[3px] px-1", className)}
    >
      {Array.from({ length: cuts }, (_, index) => (
        <motion.span
          key={index}
          className="h-full min-w-0 flex-1 rounded-[1px] bg-primary"
          style={{ skewX: -18 }}
          initial={{ opacity: 0.15 }}
          animate={{ opacity: [0.15, 1, 0.15] }}
          transition={{
            duration: 1.6,
            repeat: Infinity,
            delay: (index / cuts) * 1.2,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  )
}

export function AnimatedNumber({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const shown = React.useRef(0)
  const reduced = useReducedMotion()

  React.useEffect(() => {
    const controls = animate(shown.current, value, {
      duration: reduced ? 0 : 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (current) => {
        shown.current = current
        if (ref.current) {
          ref.current.textContent = String(Math.round(current))
        }
      },
    })
    return () => controls.stop()
  }, [value, reduced])

  return (
    <span className={cn("tabular-nums", className)}>
      <span ref={ref} aria-hidden>
        0
      </span>
      <span className="sr-only">{value}</span>
    </span>
  )
}
