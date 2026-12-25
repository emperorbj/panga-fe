"use client"

import * as React from "react"

/**
 * Takes a secret token from the part of the link after #, which browsers never
 * send to a server. Keeps it for this tab, so it survives logging in.
 */
export function useLinkToken(storageKey: string) {
  const [token, setToken] = React.useState<string | null>(null)

  React.useEffect(() => {
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get(
      "token"
    )
    if (fromLink) {
      sessionStorage.setItem(storageKey, fromLink)
      window.history.replaceState(null, "", window.location.pathname)
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it
    setToken(fromLink ?? sessionStorage.getItem(storageKey) ?? "")
  }, [storageKey])

  const forget = React.useCallback(
    () => sessionStorage.removeItem(storageKey),
    [storageKey]
  )

  /** Null until we have looked. */
  return { token, setToken, forget }
}
