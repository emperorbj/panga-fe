import {
  callAuthApi,
  clearSession,
  getRefreshToken,
  passOn,
  startSession,
} from "@/lib/session-cookies"

export async function POST() {
  const refreshToken = await getRefreshToken()
  if (!refreshToken) {
    await clearSession()
    return Response.json(
      { statusCode: 401, message: "Not logged in" },
      { status: 401 }
    )
  }
  const response = await callAuthApi("refresh", { refreshToken })
  if (response.ok) {
    return startSession(response)
  }
  // Only then is the token really dead. After a 502 it may still work.
  if (response.status === 401) {
    await clearSession()
  }
  return passOn(response)
}
