import "server-only"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { SESSION_HINT } from "@/lib/session-hint"

const REFRESH_COOKIE = "panga_refresh"
const THIRTY_DAYS = 30 * 24 * 60 * 60 // as long as the API keeps a refresh token

interface Tokens {
  accessToken: string
  expiresIn: number
  refreshToken: string
}

const shared = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const

export async function getRefreshToken() {
  return (await cookies()).get(REFRESH_COOKIE)?.value
}

export async function clearSession() {
  const jar = await cookies()
  jar.set(REFRESH_COOKIE, "", { ...shared, path: "/api/auth", maxAge: 0 })
  jar.set(SESSION_HINT, "", { ...shared, path: "/", maxAge: 0 })
}

/** Calls the API, or answers 502 if it can't be reached. */
export async function callAuthApi(action: string, body: unknown) {
  try {
    return await fetch(`${process.env.PANGA_API_URL}/auth/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    })
  } catch (error) {
    console.error(`Could not reach the panga API for ${action}`, error)
    return Response.json(
      { statusCode: 502, message: "Panga is not reachable right now" },
      { status: 502 }
    )
  }
}

/**
 * Keeps the refresh token in a cookie that scripts can't read, and gives the
 * browser only the short-lived access token.
 */
export async function startSession(response: Response) {
  const { accessToken, expiresIn, refreshToken }: Tokens = await response.json()
  const jar = await cookies()
  jar.set(REFRESH_COOKIE, refreshToken, {
    ...shared,
    path: "/api/auth",
    maxAge: THIRTY_DAYS,
  })
  jar.set(SESSION_HINT, "1", { ...shared, path: "/", maxAge: THIRTY_DAYS })
  return NextResponse.json({ accessToken, expiresIn })
}

/** Passes on an error from the API as it is. */
export async function passOn(response: Response) {
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: {
      "content-type":
        response.headers.get("content-type") ?? "application/json",
    },
  })
}
