import { setResponseHeader } from "@tanstack/react-start/server"

/**
 * Wraps a server function's handler so Vercel's CDN shares its answer between
 * visitors for `seconds`, and as long again while it fetches a fresh one. A
 * failure (null) isn't kept, so the next check asks the service again.
 */
export function shareFor<T>(seconds: number, handler: () => Promise<T | null>) {
  return async () => {
    const answer = await handler()
    setResponseHeader(
      "Cache-Control",
      answer === null
        ? "no-store"
        : `public, s-maxage=${seconds}, stale-while-revalidate=${seconds}`
    )
    return answer
  }
}
