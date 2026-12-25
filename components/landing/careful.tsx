"use client"

import * as React from "react"
import { MailIcon } from "lucide-react"
import { motion, useInView } from "motion/react"

import { SeverityMark } from "@/components/shared/marks"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

const CARDS = [
  {
    title: "Slow on purpose",
    text: "Only GET requests, never more than 2 a second, and 200 endpoints per scan.",
    scene: PaceScene,
    className: "lg:col-span-3",
  },
  {
    title: "Your key stays secret",
    text: "It's encrypted when you save it, and never shown again.",
    scene: KeyScene,
    className: "lg:col-span-2",
  },
  {
    title: "Scans while you sleep",
    text: "Every day or every week, without anyone clicking.",
    scene: WeekScene,
    className: "lg:col-span-2",
  },
  {
    title: "Tells you when it matters",
    text: "You get an email about new critical and high findings.",
    scene: AlertScene,
    className: "lg:col-span-3",
  },
]

export function Careful() {
  return (
    <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {CARDS.map(({ title, text, scene: Scene, className }) => (
        <li
          key={title}
          className={cn(
            "flex flex-col overflow-hidden rounded-2xl border bg-card",
            className
          )}
        >
          <div aria-hidden className="relative h-48 overflow-hidden">
            <Scene />
          </div>
          <div className="p-6 pt-2">
            <h3 className="text-xl font-semibold">{title}</h3>
            <p className="mt-1.5 text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Two cuts leave every second, just like in a real scan. */
function PaceScene() {
  const reduced = useReducedMotion()
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
      {Array.from({ length: 10 }, (_, index) => (
        <motion.span
          key={index}
          className="absolute h-20 w-3 rounded-[2px] bg-primary"
          style={{ skewX: -18, left: `${index * 10 + 4}%` }}
          animate={reduced ? undefined : { left: ["-6%", "106%"] }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: "linear",
            delay: index * -0.5,
          }}
        />
      ))}
    </div>
  )
}

const KEY = "my-real-api-key-4821"
const LETTERS = "x9#Kq2$Lm7&Zr4%Wt8@Bv"

function KeyScene() {
  const ref = React.useRef<HTMLDivElement>(null)
  const isInView = useInView(ref)
  const reduced = useReducedMotion()
  const [tick, setTick] = React.useState(0)

  React.useEffect(() => {
    if (!isInView || reduced) return
    const timer = setInterval(() => setTick((now) => (now + 1) % 70), 70)
    return () => clearInterval(timer)
  }, [isInView, reduced])

  // First readable, then locked letter by letter.
  const locked = reduced ? KEY.length : Math.max(0, tick - 14)
  return (
    <div
      ref={ref}
      className="absolute inset-0 flex flex-wrap content-center justify-center gap-1 px-6"
    >
      {[...KEY].map((letter, index) => {
        const isLocked = index < locked
        const isBusy = isLocked && index > locked - 6
        return (
          <span
            key={index}
            className={cn(
              "grid h-9 w-6 -skew-x-[18deg] place-items-center rounded-[3px] font-mono text-sm transition-colors duration-200",
              isLocked ? "bg-primary text-white" : "bg-foreground/8"
            )}
          >
            <span className="skew-x-[18deg]">
              {isBusy
                ? LETTERS[(index * 7 + tick) % LETTERS.length]
                : isLocked
                  ? "•"
                  : letter}
            </span>
          </span>
        )
      })}
    </div>
  )
}

const DAYS = ["M", "T", "W", "T", "F", "S", "S"]

function WeekScene() {
  const reduced = useReducedMotion()
  return (
    <div className="absolute inset-0 flex items-end justify-center gap-3 px-8 pb-6">
      {DAYS.map((day, index) => (
        <span key={index} className="flex flex-1 flex-col items-center gap-3">
          <span className="relative h-24 w-full max-w-7 -skew-x-[18deg] overflow-hidden rounded-[2px] bg-foreground/8">
            <motion.span
              className="absolute inset-0 origin-bottom bg-primary"
              animate={reduced ? undefined : { scaleY: [0, 1, 1, 0] }}
              transition={{
                duration: 5,
                times: [0, 0.08, 0.85, 1],
                delay: index * 0.45,
                repeat: Infinity,
                repeatDelay: 0.6,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          </span>
          <span className="text-xs text-muted-foreground">{day}</span>
        </span>
      ))}
    </div>
  )
}

function AlertScene() {
  const reduced = useReducedMotion()
  return (
    <div className="absolute inset-0 grid place-items-center px-6">
      <motion.div
        className="flex w-full max-w-sm items-center gap-4 rounded-xl border bg-popover p-4 shadow-xl"
        animate={
          reduced
            ? undefined
            : {
                y: [130, 0, 0, 0, -130],
                rotate: [8, 0, 0, 0, -4],
                opacity: [0, 1, 1, 1, 0],
              }
        }
        transition={{
          duration: 5.5,
          times: [0, 0.1, 0.5, 0.92, 1],
          repeat: Infinity,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-white">
          <MailIcon className="size-5" />
        </span>
        <span className="min-w-0 text-sm">
          <span className="block font-medium">New finding in Shop API</span>
          <span className="mt-1 flex items-center gap-2 text-muted-foreground">
            <SeverityMark severity="CRITICAL" /> Answers without a login
          </span>
        </span>
      </motion.div>
    </div>
  )
}
