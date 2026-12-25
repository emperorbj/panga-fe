import type { CityBlock } from "@/components/city/city-scene"
import type {
  Endpoint,
  Finding,
  ScanResult,
  TrackedFinding,
} from "@/lib/api/types"
import { bySeverity, PROBLEM_LABELS } from "@/lib/format"

/** More would be too small to see. A scan checks at most 200. */
const MAX_BLOCKS = 240

const keyOf = ({ method, path }: { method: string; path: string }) =>
  `${method} ${path}`

function worstByEndpoint<T extends Finding>(findings: T[]) {
  const worst = new Map<string, T>()
  for (const finding of [...findings].sort(bySeverity)) {
    const key = keyOf(finding)
    if (!worst.has(key)) worst.set(key, finding)
  }
  return worst
}

/** A scan leaves these alone. */
export const isSkipped = ({ method, path, pathValues }: Endpoint) =>
  method !== "GET" || (path.includes("{") && !pathValues)

/** The API as it is now, from the findings that are still open. */
export function currentBlocks(
  endpoints: Endpoint[],
  open: TrackedFinding[]
): CityBlock[] {
  const worst = worstByEndpoint(open)
  return endpoints.slice(0, MAX_BLOCKS).map((endpoint) => {
    const id = keyOf(endpoint)
    const finding = worst.get(id)
    if (finding) {
      const { severity, title } = finding
      return { id, label: id, state: "found", severity, note: title }
    }
    return isSkipped(endpoint)
      ? { id, label: id, state: "skipped", note: "Not part of a scan" }
      : { id, label: id, state: "ok", note: "No open findings" }
  })
}

/** One scan, also while it is still running. */
export function scanBlocks(
  endpoints: { method: string; path: string }[],
  results: ScanResult[],
  findings: Finding[]
): CityBlock[] {
  const worst = worstByEndpoint(findings)
  const byKey = new Map(results.map((result) => [keyOf(result), result]))
  return endpoints.slice(0, MAX_BLOCKS).map((endpoint) => {
    const id = keyOf(endpoint)
    const finding = worst.get(id)
    const result = byKey.get(id)
    if (finding) {
      const { severity, title } = finding
      return { id, label: id, state: "found", severity, note: title }
    }
    if (!result) {
      return { id, label: id, state: "waiting", note: "Waiting" }
    }
    return result.problem
      ? {
          id,
          label: id,
          state: "skipped",
          note: PROBLEM_LABELS[result.problem],
        }
      : { id, label: id, state: "ok", note: `Answered ${result.statusCode}` }
  })
}
