"use client"

import * as React from "react"
import { CheckIcon, FileTextIcon } from "lucide-react"
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react"

import { ApiCity } from "@/components/city/api-city"
import type { CityBlock } from "@/components/city/city-scene"
import { BladeField } from "@/components/fx/blade-field"
import { DEMO_ENDPOINTS } from "@/components/landing/demo-api"
import { SeverityLabel } from "@/components/shared/marks"
import { cn } from "@/lib/utils"

const STEPS = [
  {
    title: "Prove it's yours",
    text: "Put a code in a small text file on your server. Panga never scans a host that nobody has claimed.",
  },
  {
    title: "Import your OpenAPI file",
    text: "Upload it or paste a link. Panga learns every endpoint, and which ones should need a login.",
  },
  {
    title: "Watch it try the doors",
    text: "Panga asks each protected endpoint three times: with your key, without one, and with a key it made up. Only the first should work.",
  },
]
const CODE = "panga-7f3k9x2m4q8w"
const EASE = [0.16, 1, 0.3, 1] as const

/** Three steps that play as the visitor scrolls. */
export function Story() {
  const ref = React.useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  })
  // In 1/60ths, so that scrolling only renders when something changes.
  const [at, setAt] = React.useState(0)
  useMotionValueEvent(scrollYProgress, "change", (value) =>
    setAt(Math.round(value * 60) / 60)
  )
  const step = Math.min(2, Math.floor(at * 3))
  // Each scene is complete a bit before the next one starts.
  const part = Math.min(1, (at * 3 - step) * 1.4)

  return (
    <section
      ref={ref}
      aria-label="How it works"
      className="relative h-[340svh] bg-[oklch(0.45_0.25_264)] text-white"
    >
      <div className="sticky top-0 flex h-svh items-center overflow-hidden">
        <BladeField className="opacity-45" />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-16">
          <ol className="relative grid lg:gap-10">
            {STEPS.map(({ title, text }, index) => (
              <li
                key={title}
                className={cn(
                  // On a phone they share one spot.
                  "col-start-1 row-start-1 transition-[opacity,translate] duration-500 lg:col-start-auto lg:row-start-auto",
                  index === step
                    ? "opacity-100"
                    : "opacity-0 max-lg:translate-y-4 lg:opacity-60"
                )}
              >
                <h2 className="text-3xl font-semibold sm:text-4xl xl:text-5xl">
                  {title}
                </h2>
                <p className="mt-3 max-w-md text-white/85">{text}</p>
                <span
                  aria-hidden
                  className="mt-5 block h-1 max-w-md -skew-x-[18deg] overflow-hidden bg-white/20"
                >
                  <span
                    className="block h-full origin-left bg-white"
                    style={{
                      scale: `${index < step ? 1 : index === step ? part : 0} 1`,
                    }}
                  />
                </span>
              </li>
            ))}
          </ol>
          <div aria-hidden className="relative h-[46svh] lg:h-[62svh]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={step}
                className="absolute inset-0 grid items-center"
                initial={{ opacity: 0, x: 90, skewX: -10 }}
                animate={{ opacity: 1, x: 0, skewX: 0 }}
                exit={{ opacity: 0, x: -90, skewX: -10 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                {step === 0 && <VerifyScene part={part} />}
                {step === 1 && <ImportScene part={part} />}
                {step === 2 && <DoorsScene part={part} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

const sheet =
  "dark overflow-hidden rounded-2xl bg-[oklch(0.16_0.03_264)] text-white shadow-2xl shadow-black/40"

function VerifyScene({ part }: { part: number }) {
  const typed = CODE.slice(0, Math.round(part * 1.5 * CODE.length))
  const isFound = part >= 0.85
  return (
    <div className="relative">
      <div className={sheet}>
        <p className="flex items-center gap-2 border-b border-white/10 px-5 py-3.5 font-mono text-[13px] text-white/70">
          <FileTextIcon className="size-4 shrink-0" />
          <span className="truncate">/.well-known/panga-verification.txt</span>
        </p>
        <p className="px-5 py-12 font-mono text-xl sm:px-8 sm:py-16 sm:text-3xl">
          {typed}
          <span className="ml-1 inline-block h-[1.1em] w-[0.5em] -skew-x-[18deg] animate-pulse bg-white/70 align-text-bottom" />
        </p>
      </div>
      <motion.p
        className="absolute -right-1 -bottom-7 flex items-center gap-2.5 rounded-xl bg-white px-5 py-3.5 font-medium text-[oklch(0.3_0.1_264)] shadow-xl sm:-right-4"
        initial={false}
        animate={
          isFound
            ? { opacity: 1, scale: 1, rotate: 0 }
            : { opacity: 0, scale: 1.7, rotate: -10 }
        }
        transition={{ type: "spring", stiffness: 380, damping: 20 }}
      >
        <CheckIcon className="size-5 text-[#06702f]" />
        api.shop.example is yours
      </motion.p>
    </div>
  )
}

function ImportScene({ part }: { part: number }) {
  const count = Math.max(1, Math.round(part * DEMO_ENDPOINTS.length))
  const blocks = React.useMemo(
    () =>
      DEMO_ENDPOINTS.map(({ id, method }, index): CityBlock => {
        const state =
          index >= count ? "waiting" : method === "GET" ? "ok" : "skipped"
        return { id, label: id, state }
      }),
    [count]
  )
  return (
    <div className={cn(sheet, "grid h-full grid-rows-[auto_1fr]")}>
      <div className="h-28 overflow-hidden border-b border-white/10 [mask-image:linear-gradient(transparent,black_45%)] px-5 sm:h-36">
        <div className="flex h-full flex-col justify-end pb-3 font-mono text-[13px] leading-6">
          {DEMO_ENDPOINTS.slice(Math.max(0, count - 6), count).map(
            ({ id, method, path }) => (
              <motion.p
                key={id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <span className="text-link">{path}</span>
                <span className="text-white/60">: {method.toLowerCase()}</span>
              </motion.p>
            )
          )}
        </div>
      </div>
      <ApiCity blocks={blocks} summary="" className="min-h-0" />
    </div>
  )
}

const DOORS = [
  { key: "Your key", status: 200, isRight: true },
  { key: "No key", status: 200, isRight: false },
  { key: "Made-up key", status: 200, isRight: false },
]

function DoorsScene({ part }: { part: number }) {
  const isDone = part >= 0.9
  return (
    <div className={cn(sheet, "p-5 sm:p-8")}>
      <p className="font-mono text-sm sm:text-base">
        <span className="mr-2 text-link">GET</span>/orders
      </p>
      <ul className="mt-5 space-y-3 sm:mt-7 sm:space-y-4">
        {DOORS.map(({ key, status, isRight }, index) => {
          const way = Math.max(0, Math.min(1, (part - index * 0.25) * 4.5))
          const hasAnswer = way === 1
          return (
            <li key={key} className="flex items-center gap-3 text-sm sm:gap-4">
              <span className="w-24 shrink-0 text-white/80">{key}</span>
              <span className="relative h-9 flex-1 overflow-hidden rounded-md bg-white/6">
                <span
                  className="absolute inset-y-0 left-0 origin-left -skew-x-[18deg]"
                  style={{
                    width: `${way * 108}%`,
                    background: `linear-gradient(90deg, transparent, ${
                      hasAnswer && !isRight ? "#ee5555" : "#5c85ff"
                    })`,
                  }}
                />
              </span>
              <motion.span
                className={cn(
                  "w-11 text-right font-mono text-lg font-medium",
                  isRight ? "text-good-ink" : "text-critical"
                )}
                initial={false}
                animate={{
                  opacity: hasAnswer ? 1 : 0,
                  scale: hasAnswer ? 1 : 2,
                }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
              >
                {status}
              </motion.span>
            </li>
          )
        })}
      </ul>
      <motion.div
        className="mt-5 rounded-xl bg-critical/15 p-4 sm:mt-7 sm:p-5"
        initial={false}
        animate={isDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <SeverityLabel severity="CRITICAL" />
        <p className="mt-1.5 font-heading text-xl font-semibold">
          Answers without a login
        </p>
        <p className="mt-1 text-sm text-white/75">
          Returned 200 without a key. Check the key or token before returning
          any data.
        </p>
      </motion.div>
    </div>
  )
}
