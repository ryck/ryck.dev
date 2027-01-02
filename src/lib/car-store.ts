import { mkdir, readFile, writeFile } from "node:fs/promises"
import { get, put } from "@vercel/blob"
import { addCacheTag, dangerouslyDeleteByTag } from "@vercel/functions"
import { addTrip } from "@/lib/car"
import type { CarTrip } from "@/lib/car"

// Server only: every trip's summary, in one private file, so only the server
// can read it with the store's credentials
const TRIPS = "car/trips.json"

// In dev without a Blob store, the trips go to a gitignored file instead
const LOCAL_TRIPS = ".car/trips.json"
const savesToFile = () =>
  import.meta.env.DEV &&
  !process.env.BLOB_READ_WRITE_TOKEN &&
  !process.env.BLOB_STORE_ID

// Tags every cached response with car numbers, so a new trip can clear them
const CACHE_TAG = "car"

/** Marks the current response as showing car numbers. */
export const tagCarResponse = () => addCacheTag(CACHE_TAG)

/** Drops cached pages with car numbers, so the next visitor sees the new trip. */
export const clearCarCache = () => dangerouslyDeleteByTag(CACHE_TAG)

/** Every trip kept so far, oldest first. */
export async function getTrips(): Promise<Array<CarTrip>> {
  if (savesToFile()) {
    const text = await readFile(LOCAL_TRIPS, "utf8").catch(() => null)
    return text ? (JSON.parse(text) as Array<CarTrip>) : []
  }
  // Straight from storage, so a read never lags behind the last write
  const result = await get(TRIPS, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200) return []
  return (await new Response(result.stream).json()) as Array<CarTrip>
}

/**
 * Adds a trip, or replaces it when the app sends it again: one write per
 * trip, well inside Blob's free tier.
 */
export async function saveTrip(trip: CarTrip) {
  const trips = addTrip(await getTrips(), trip)
  if (savesToFile()) {
    await mkdir(".car", { recursive: true })
    await writeFile(LOCAL_TRIPS, JSON.stringify(trips, null, 2))
    return
  }
  await put(TRIPS, JSON.stringify(trips), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  })
}
