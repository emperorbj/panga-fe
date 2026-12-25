import * as React from "react"

/**
 * Calls draw for every frame while the element is on screen. With `still`, it
 * draws once each time draw changes, for people who want less motion.
 */
export function useFrameLoop(
  ref: React.RefObject<Element | null>,
  draw: (seconds: number, delta: number) => void,
  still: boolean
) {
  const latest = React.useRef(draw)
  React.useEffect(() => {
    latest.current = draw
    if (still) draw(0, 1)
  }, [draw, still])

  React.useEffect(() => {
    const element = ref.current
    if (!element || still) return
    let frame = 0
    let last = 0

    const tick = (now: number) => {
      // A tab that was hidden must not jump ahead.
      const delta = Math.min((now - last) / 1000, 1 / 30)
      last = now
      latest.current(now / 1000, delta)
      frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [ref, still])
}
