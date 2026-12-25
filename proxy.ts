import { NextResponse, type NextRequest } from "next/server"
import { safeNext } from "@/lib/safe-next"
import { SESSION_HINT } from "@/lib/session-hint"

/** Saves a flash of the wrong page. The API does the real check. */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl
  const hasSession = request.cookies.has(SESSION_HINT)

  if (pathname === "/login" || pathname === "/register") {
    return hasSession
      ? NextResponse.redirect(
          new URL(safeNext(searchParams.get("next")), request.url)
        )
      : NextResponse.next()
  }
  if (!hasSession) {
    const login = new URL("/login", request.url)
    login.searchParams.set("next", pathname + search)
    return NextResponse.redirect(login)
  }
  return NextResponse.next()
}

export const config = { matcher: ["/w/:path*", "/login", "/register"] }
