import { isAxiosError } from "axios"

export function errorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}

/** One sentence for the user. The API's own messages say what to fix. */
export function errorMessage(error: unknown): string {
  if (!isAxiosError(error)) {
    return "Something went wrong. Try again."
  }
  const { response } = error
  if (!response) {
    return "Could not reach panga. Check your connection and try again."
  }
  const message: unknown = response.data?.message
  if (response.status === 429) {
    return typeof message === "string" && !message.includes("Throttler")
      ? message
      : "Too many requests. Wait a minute, then try again."
  }
  if (response.status >= 500 && response.status !== 503) {
    return "Panga has a problem right now. Try again in a few minutes."
  }
  const text = Array.isArray(message) ? message[0] : message
  return typeof text === "string" && text
    ? text.charAt(0).toUpperCase() + text.slice(1)
    : "Something went wrong. Try again."
}
