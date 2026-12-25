import {
  callAuthApi,
  clearSession,
  getRefreshToken,
} from "@/lib/session-cookies"

export async function POST() {
  const refreshToken = await getRefreshToken()
  if (refreshToken) {
    const response = await callAuthApi("logout", { refreshToken })
    if (!response.ok) {
      console.error(`Could not cancel a refresh token: ${response.status}`)
    }
  }
  await clearSession()
  return new Response(null, { status: 204 })
}
