import { createHash, timingSafeEqual } from "node:crypto"
import { createFileRoute } from "@tanstack/react-router"
import { hasNumbers, parseHealthDays, parseHealthExport } from "@/lib/health"
import {
  clearHealthCache,
  getCurrentToday,
  saveHistory,
  saveToday,
  tagHealthResponse,
} from "@/lib/health-store"

/**
 * Webhook for the Health Data Export iOS app. It POSTs JSON here on its
 * schedule with the bearer token set in the app. Today's numbers are kept, and
 * a few from each finished day for the charts on /stats/health. Anyone can GET them: they're what /stats already shows.
 */
export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkToken(request)
        if (denied) return denied

        let body: unknown
        try {
          body = JSON.parse(await request.text())
        } catch {
          return new Response("Expected a JSON body", { status: 400 })
        }

        const today = parseHealthExport(body)
        // The app's test ping isn't an export; accept it without a write
        if (today) {
          // An export with nothing for today keeps the last numbers shown
          if (hasNumbers(today)) await saveToday(today)
          // The finished days are saved either way: an empty export has none,
          // so it changes nothing there
          await saveHistory(parseHealthDays(body))
          await clearHealthCache()
        }
        return new Response(null, { status: 204 })
      },
      GET: async () => {
        // Cached like the page and cleared on each export, so requests don't
        // each read from Blob, whose free tier caps reads
        await tagHealthResponse()
        const headers = {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300",
          "Access-Control-Allow-Origin": "*",
        }
        const today = await getCurrentToday()
        // Nothing sent today: an empty response rather than a JSON null
        if (!today) return new Response(null, { status: 204, headers })
        return Response.json(today, { headers })
      },
    },
  },
})

// Hashed first so both sides have the same length, as timingSafeEqual needs
const digest = (value: string) => createHash("sha256").update(value).digest()

/** A response to send back when the bearer token is missing or wrong. */
function checkToken(request: Request) {
  const token = process.env.HEALTH_WEBHOOK_TOKEN
  if (!token) {
    console.warn("Health: missing HEALTH_WEBHOOK_TOKEN")
    return new Response("Not configured", { status: 503 })
  }
  const header = request.headers.get("authorization") ?? ""
  if (!timingSafeEqual(digest(header), digest(`Bearer ${token}`))) {
    return new Response("Unauthorized", { status: 401 })
  }
  return null
}
