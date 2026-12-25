import * as React from "react"

import type { CityBlock } from "@/components/city/city-scene"
import { DEMO_ENDPOINTS, DEMO_FINDINGS } from "@/components/landing/demo-api"
import { useReducedMotion } from "@/hooks/use-reduced-motion"

const CHECK_MS = 260
const WAIT_FOR_VISITOR_MS = 6000
const NEXT_FIX_MS = 1600
const RESTART_MS = 4500

interface State {
  checked: number
  fixed: string[]
  /** The visitor takes over from the example for a while. */
  touched: boolean
}

type Action = { type: "tick" } | { type: "fix"; id: string } | { type: "again" }

const START: State = { checked: 0, fixed: [], touched: false }

function reduce(state: State, action: Action): State {
  if (action.type === "again") return START
  if (action.type === "fix") {
    return state.fixed.includes(action.id)
      ? state
      : { ...state, fixed: [...state.fixed, action.id], touched: true }
  }
  if (state.checked < DEMO_ENDPOINTS.length) {
    return { ...state, checked: state.checked + 1 }
  }
  const next = DEMO_FINDINGS.find(({ id }) => !state.fixed.includes(id))
  return next
    ? { ...state, fixed: [...state.fixed, next.id], touched: false }
    : START
}

/** Scans the example API, fixes it, and starts again. */
export function useDemoScan(isPlaying: boolean) {
  const reduced = useReducedMotion()
  const [state, dispatch] = React.useReducer(reduce, START)
  const { fixed, touched } = state
  const checked = reduced ? DEMO_ENDPOINTS.length : state.checked
  const isScanning = checked < DEMO_ENDPOINTS.length
  const isDone = fixed.length === DEMO_FINDINGS.length

  React.useEffect(() => {
    if (!isPlaying || reduced) return
    const wait = isScanning
      ? CHECK_MS
      : isDone
        ? RESTART_MS
        : fixed.length === 0 || touched
          ? WAIT_FOR_VISITOR_MS
          : NEXT_FIX_MS
    const timer = setTimeout(() => dispatch({ type: "tick" }), wait)
    return () => clearTimeout(timer)
  }, [isPlaying, reduced, isScanning, isDone, touched, checked, fixed])

  const blocks = React.useMemo(
    () =>
      DEMO_ENDPOINTS.map(({ id, method }, index): CityBlock => {
        const finding = DEMO_FINDINGS.find((item) => item.id === id)
        if (index > checked || (index === checked && method !== "GET")) {
          return { id, label: id, state: "waiting", note: "Waiting" }
        }
        if (index === checked) {
          return { id, label: id, state: "checking", note: "Checking" }
        }
        if (method !== "GET") {
          const note = "Skipped, scans only send GET"
          return { id, label: id, state: "skipped", note }
        }
        if (!finding) return { id, label: id, state: "ok", note: "Looks fine" }
        if (fixed.includes(id)) {
          return { id, label: id, state: "fixed", note: finding.fix }
        }
        const { severity, title } = finding
        return { id, label: id, state: "found", severity, note: title }
      }),
    [checked, fixed]
  )

  const found = DEMO_FINDINGS.filter(({ id }) =>
    DEMO_ENDPOINTS.slice(0, checked).some((endpoint) => endpoint.id === id)
  )
  const current = DEMO_ENDPOINTS[checked]
  return {
    blocks,
    found,
    fixed,
    checked,
    isScanning,
    isDone,
    activeId: current?.method === "GET" ? current.id : null,
    score: found
      .filter(({ id }) => !fixed.includes(id))
      .reduce((left, { cost }) => left - cost, 100),
    fix: (id: string) => dispatch({ type: "fix", id }),
    again: () => dispatch({ type: "again" }),
  }
}
