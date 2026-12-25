"use client"

import * as React from "react"
import { useTheme } from "next-themes"

import { CityScene, type CityBlock } from "@/components/city/city-scene"
import { useFrameLoop } from "@/hooks/use-frame-loop"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

/**
 * An API as a city: one block for each endpoint. It's a picture of data that
 * the page also shows as text, so screen readers only get the summary.
 */
export function ApiCity({
  blocks,
  activeId = null,
  focusId = null,
  onPick,
  summary,
  className,
}: {
  blocks: CityBlock[]
  /** The one that is being checked now. */
  activeId?: string | null
  /** Shows its label when the pointer is not on another one. */
  focusId?: string | null
  /** Only called for blocks with a finding. */
  onPick?: (id: string) => void
  summary: string
  className?: string
}) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const label = React.useRef<HTMLDivElement>(null)
  const scene = React.useRef<CityScene | null>(null)
  const [hoverId, setHoverId] = React.useState<string | null>(null)
  const { resolvedTheme } = useTheme()
  const reduced = useReducedMotion()

  const shownId = hoverId ?? focusId
  const shown = blocks.find(({ id }) => id === shownId)
  const canPick = (id: string | null) =>
    !!onPick && blocks.some((item) => item.id === id && item.state === "found")

  const draw = React.useCallback(
    (seconds: number, delta: number) => {
      if (!canvas.current) return
      scene.current ??= new CityScene(canvas.current)
      const city = scene.current
      city.activeId = activeId
      city.draw(seconds, delta, reduced)

      const at = shownId ? city.anchor(shownId) : null
      if (label.current && at) {
        const half = label.current.offsetWidth / 2
        const width = canvas.current.clientWidth
        const x = Math.max(half, Math.min(width - half, at.x))
        const y = Math.max(label.current.offsetHeight, at.y)
        label.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
      }
    },
    [activeId, shownId, reduced]
  )

  // Before the first frame, and before `still` draws its only one.
  React.useLayoutEffect(() => {
    if (!canvas.current) return
    scene.current ??= new CityScene(canvas.current)
    scene.current.setBlocks(blocks)
    if (reduced) draw(0, 1)
  }, [blocks, reduced, draw])

  React.useEffect(() => {
    // The theme's class is on the page after this effect of its provider.
    const frame = requestAnimationFrame(() => {
      scene.current?.readColors()
      if (reduced) draw(0, 1)
    })
    return () => cancelAnimationFrame(frame)
  }, [resolvedTheme, reduced, draw])

  useFrameLoop(canvas, draw, reduced)

  function locate(event: React.MouseEvent) {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  return (
    <div
      role="img"
      aria-label={summary}
      className={cn("relative select-none", className)}
    >
      <canvas
        ref={canvas}
        className={cn(
          "absolute inset-0 size-full",
          canPick(hoverId) && "cursor-pointer"
        )}
        onPointerMove={(event) => {
          const at = locate(event)
          scene.current?.setPointer(at)
          setHoverId(scene.current?.find(at.x, at.y) ?? null)
        }}
        onPointerLeave={() => {
          scene.current?.setPointer(null)
          setHoverId(null)
        }}
        onClick={(event) => {
          // The block may have moved a little since the pointer got there.
          const at = locate(event)
          const id = [hoverId, scene.current?.find(at.x, at.y) ?? null].find(
            canPick
          )
          if (id) onPick?.(id)
        }}
      />
      <div
        ref={label}
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-10 w-max max-w-64 rounded-lg border bg-popover/90 px-2.5 py-1.5 shadow-lg backdrop-blur-sm transition-opacity duration-150",
          shown ? "opacity-100" : "opacity-0"
        )}
      >
        {shown && (
          <>
            <span className="block truncate font-mono text-xs">
              {shown.label}
            </span>
            {shown.note && (
              <span className="block text-xs text-muted-foreground">
                {shown.note}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  )
}
