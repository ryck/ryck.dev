import { createFileRoute } from "@tanstack/react-router"
import { carStats } from "@/lib/car"
import { getTrips, tagCarResponse } from "@/lib/car-store"
import { getFlights, tagFlightsResponse } from "@/lib/flights-store"
import { fetchBookStats, fetchReading } from "@/lib/hardcover"
import { getCurrentToday, tagHealthResponse } from "@/lib/health-store"
import { buildMe } from "@/lib/me"
import type { MeSources } from "@/lib/me"
import { fetchWatching } from "@/lib/plex"
import { fetchGaming, fetchGamingStats } from "@/lib/psn"
import { fetchListening, fetchSpotifyStats } from "@/lib/spotify"
import { fetchGitHubStats } from "@/lib/stats"

// Long enough for a slow answer, short enough that one service that's down
// (Plex is a server at home) doesn't hold up the rest
const TIMEOUT_MS = 4000

/** The source's answer, or null if it fails or takes too long. */
async function settle<T>(source: () => Promise<T | null>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS)
  })
  try {
    return await Promise.race([source(), timeout])
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Everything about me as JSON: who I am, and what I'm listening to, reading,
 * watching and playing, with today's health and the headline totals from
 * /stats. Anyone can GET it, from anywhere.
 */
export const Route = createFileRoute("/api/me")({
  server: {
    handlers: {
      GET: async () => {
        // Cleared with the health, flights and car pages when new numbers arrive
        await Promise.all([
          tagHealthResponse(),
          tagFlightsResponse(),
          tagCarResponse(),
        ])

        const [
          listening,
          reading,
          watching,
          playing,
          health,
          flights,
          car,
          books,
          games,
          github,
          music,
        ] = await Promise.all([
          settle(() => fetchListening()),
          settle(() => fetchReading()),
          settle(() => fetchWatching()),
          settle(() => fetchGaming()),
          settle(() => getCurrentToday()),
          settle(() => getFlights()),
          settle(async () => carStats(await getTrips(), new Date())),
          settle(() => fetchBookStats()),
          settle(() => fetchGamingStats()),
          settle(() => fetchGitHubStats()),
          settle(() => fetchSpotifyStats()),
        ])
        const sources: MeSources = {
          listening,
          reading,
          watching,
          playing,
          health,
          flights,
          car,
          books,
          games,
          github,
          music,
        }

        return Response.json(buildMe(sources, new Date()), {
          headers: {
            // As fresh as the live cards on /now
            "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
            "Access-Control-Allow-Origin": "*",
          },
        })
      },
    },
  },
})
