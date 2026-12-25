/** Where to go after logging in. Never another website. */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/w"
}
