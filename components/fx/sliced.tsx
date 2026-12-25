"use client"

import * as React from "react"
import { motion, useAnimationControls, useInView } from "motion/react"

import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

const EASE = [0.16, 1, 0.3, 1] as const
// Room for letters that hang below the line.
const HALVES = [
  { clip: "polygon(-5% -10%, 105% -10%, 105% 34%, -5% 66%)", way: 1 },
  { clip: "polygon(-5% 66%, 105% 34%, 105% 115%, -5% 115%)", way: -1 },
]

/** Text that a blade cuts in two when it appears, and again on hover. */
export function Sliced({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const controls = useAnimationControls()
  const isInView = useInView(ref, { once: true, amount: 0.5 })
  const reduced = useReducedMotion()
  const isBusy = React.useRef(false)

  const cut = React.useCallback(async () => {
    if (isBusy.current || reduced) return
    isBusy.current = true
    await controls.start("cut")
    isBusy.current = false
  }, [controls, reduced])

  React.useEffect(() => {
    if (!isInView) return
    const timer = setTimeout(cut, 350)
    return () => clearTimeout(timer)
  }, [isInView, cut])

  return (
    <span
      ref={ref}
      onPointerEnter={cut}
      className={cn("relative inline-block", className)}
    >
      {/* The real text. The halves on top of it are only a picture. */}
      <span className="opacity-0">{children}</span>
      {HALVES.map(({ clip, way }) => (
        <motion.span
          key={way}
          aria-hidden
          className="absolute inset-0"
          style={{ clipPath: clip }}
          animate={controls}
          variants={{
            cut: {
              x: [0, 0, way * 22, way * 22, 0],
              y: [0, 0, way * -7, way * -7, 0],
              transition: {
                duration: 1.5,
                times: [0, 0.16, 0.3, 0.55, 1],
                ease: EASE,
              },
            },
          }}
        >
          {children}
        </motion.span>
      ))}
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
      >
        <motion.line
          x1="-8"
          y1="67"
          x2="108"
          y2="33"
          stroke="white"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={controls}
          variants={{
            cut: {
              pathLength: [0, 1, 1],
              opacity: [1, 1, 0],
              transition: { duration: 0.6, times: [0, 0.4, 1] },
            },
          }}
        />
      </svg>
    </span>
  )
}
