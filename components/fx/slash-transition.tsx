"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { motion } from "motion/react"

import { useReducedMotion } from "@/hooks/use-reduced-motion"

const BLADES = 7
const COVER_MS = 620
const GIVE_UP_MS = 4000

const SlashContext = React.createContext<() => Promise<void>>(async () => {})

/** Covers the screen with blades. They leave when the next page is there. */
export const useSlash = () => React.useContext(SlashContext)

export function SlashProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const reduced = useReducedMotion()
  const [from, setFrom] = React.useState<string | null>(null)
  const [isLeaving, setIsLeaving] = React.useState(false)
  // "/w" only looks up which workspace to open.
  const hasArrived = from !== null && pathname !== from && pathname !== "/w"

  const cover = React.useCallback(async () => {
    if (reduced) return
    setIsLeaving(false)
    setFrom(window.location.pathname)
    await new Promise((resolve) => setTimeout(resolve, COVER_MS))
  }, [reduced])

  React.useEffect(() => {
    if (from === null) return
    const timer = setTimeout(
      () => setIsLeaving(true),
      hasArrived ? 120 : GIVE_UP_MS
    )
    return () => clearTimeout(timer)
  }, [from, hasArrived])

  return (
    <SlashContext.Provider value={cover}>
      {children}
      {from !== null && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-y-0 right-[-22vh] left-[-22vh] z-100 flex"
        >
          {Array.from({ length: BLADES }, (_, index) => (
            <motion.span
              key={index}
              className="-mx-px h-full flex-1 bg-[oklch(0.45_0.25_264)]"
              style={{
                skewX: -18,
                originY: isLeaving ? 0 : 1,
                filter: `brightness(${1 + (index % 3) * 0.12})`,
              }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: isLeaving ? 0 : 1 }}
              transition={{
                duration: 0.42,
                delay: index * 0.03,
                ease: [0.76, 0, 0.24, 1],
              }}
              onAnimationComplete={() => {
                if (isLeaving && index === BLADES - 1) setFrom(null)
              }}
            />
          ))}
        </div>
      )}
    </SlashContext.Provider>
  )
}
