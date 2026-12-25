import { flushSync } from "react-dom"
import { useTheme } from "next-themes"

/** Switches between light and dark, with a slanted wipe where possible. */
export function useSwitchTheme() {
  const { resolvedTheme, setTheme } = useTheme()

  return () => {
    const next = resolvedTheme === "dark" ? "light" : "dark"
    const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!document.startViewTransition || isCalm) {
      setTheme(next)
      return
    }
    document.startViewTransition(() => {
      flushSync(() => setTheme(next))
      // The browser takes its picture right after this.
      document.documentElement.classList.toggle("dark", next === "dark")
    })
  }
}
