import { callAuthApi, passOn, startSession } from "@/lib/session-cookies"

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const response = await callAuthApi("login", body)
  return response.ok ? startSession(response) : passOn(response)
}
