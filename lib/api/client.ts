import axios, { type InternalAxiosRequestConfig } from "axios"
import { errorStatus } from "./errors"

// Kept in memory only, so it's gone when the tab closes.
let session: { accessToken: string; expiresAt: number } | null = null
let refreshing: Promise<string> | null = null

const HALF_A_MINUTE = 30_000

interface SessionResponse {
  accessToken: string
  expiresIn: number
}

const auth = axios.create({ baseURL: "/api/auth", timeout: 30_000 })

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api/panga",
  timeout: 30_000,
})

function save({ accessToken, expiresIn }: SessionResponse): string {
  session = { accessToken, expiresAt: Date.now() + expiresIn * 1000 }
  return accessToken
}

// One object for sending and receiving. A second one in this tab would also
// get the message, and reload the tab that is logging in.
const otherTabs =
  typeof window === "undefined" ? null : new BroadcastChannel("panga-session")

/** Tells the other tabs that someone logged in or out. */
const tellOtherTabs = () => otherTabs?.postMessage("changed")

/** Reloads this tab when another one logs in or out. Returns the clean-up. */
export function followOtherTabs(): () => void {
  const reload = () => window.location.reload()
  otherTabs?.addEventListener("message", reload)
  return () => otherTabs?.removeEventListener("message", reload)
}

function goToLogin() {
  session = null
  const { pathname, search } = window.location
  if (pathname.startsWith("/w")) {
    const next = encodeURIComponent(pathname + search)
    // A full page load, so nothing of the old session stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/login?next=${next}`)
  }
}

async function requestNewToken(): Promise<string> {
  try {
    return save((await auth.post<SessionResponse>("refresh")).data)
  } catch (error) {
    if (errorStatus(error) === 401) {
      goToLogin()
    }
    throw error
  }
}

/**
 * A refresh token works once, and using it twice ends the session. So there is
 * one refresh at a time: in this tab, and with a lock also across tabs.
 */
function refresh(): Promise<string> {
  refreshing ??= withLock(requestNewToken).finally(() => {
    refreshing = null
  })
  return refreshing
}

async function withLock(work: () => Promise<string>): Promise<string> {
  // Browsers only have locks on https and localhost.
  return navigator.locks
    ? await navigator.locks.request("panga-refresh", work)
    : work()
}

export async function login(body: {
  email: string
  password: string
  code?: string
}) {
  save((await auth.post<SessionResponse>("login", body)).data)
  tellOtherTabs()
}

export async function logout() {
  await auth.post("logout")
  session = null
  tellOtherTabs()
}

type Config = InternalAxiosRequestConfig & {
  /** Set for requests that need no login. */
  isPublic?: boolean
  wasRetried?: boolean
}

api.interceptors.request.use(async (config: Config) => {
  if (!config.isPublic) {
    const isFresh = session && session.expiresAt - Date.now() > HALF_A_MINUTE
    const token = isFresh ? session!.accessToken : await refresh()
    config.headers.set("Authorization", `Bearer ${token}`)
  }
  return config
})

api.interceptors.response.use(undefined, async (error: unknown) => {
  const config = axios.isAxiosError(error)
    ? (error.config as Config | undefined)
    : undefined
  // The first check matters: a failed refresh must not start another one.
  if (
    !config?.headers?.has("Authorization") ||
    errorStatus(error) !== 401 ||
    config.wasRetried
  ) {
    throw error
  }
  session = null
  config.wasRetried = true
  return api(config)
})

declare module "axios" {
  interface AxiosRequestConfig {
    isPublic?: boolean
  }
}
