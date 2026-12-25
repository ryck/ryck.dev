import { mkdir, readFile, writeFile } from "node:fs/promises"
import { get, put } from "@vercel/blob"
import { addCacheTag, dangerouslyDeleteByTag } from "@vercel/functions"
import { londonDay } from "@/lib/health"
import type { HealthDay, HealthToday } from "@/lib/health"

// Server only: where the webhook keeps the latest day's numbers. Private, so
// only the server can read it with the store's credentials
const TODAY = "health/today.json"

// The finished days, for the charts: a few numbers each, for the last year
const HISTORY = "health/history.json"
const KEEP_DAYS = 366

// In dev without a Blob store, the numbers go to gitignored files instead
const LOCAL_FILE = ".health/today.json"
const LOCAL_HISTORY = ".health/history.json"
const savesToFile = () =>
  import.meta.env.DEV &&
  !process.env.BLOB_READ_WRITE_TOKEN &&
  !process.env.BLOB_STORE_ID

// Tags every cached response with health numbers, so a new export can clear them
const CACHE_TAG = "health"

/** Marks the current response as showing health numbers. */
export const tagHealthResponse = () => addCacheTag(CACHE_TAG)

/**
 * Drops cached pages with health numbers, so the next visitor gets a fresh
 * render rather than the stale copy that invalidating would still serve once.
 */
export const clearHealthCache = () => dangerouslyDeleteByTag(CACHE_TAG)

/** One write per delivery: an hourly export stays inside Blob's free tier. */
export async function saveToday(today: HealthToday) {
  if (savesToFile()) {
    await mkdir(".health", { recursive: true })
    await writeFile(LOCAL_FILE, JSON.stringify(today, null, 2))
    return
  }
  await put(TODAY, JSON.stringify(today), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  })
}

/** The latest numbers, or null before the first export arrives. */
export async function getToday(): Promise<HealthToday | null> {
  if (savesToFile()) {
    const text = await readFile(LOCAL_FILE, "utf8").catch(() => null)
    return text ? (JSON.parse(text) as HealthToday) : null
  }
  // Straight from storage, so a read never lags behind the last write
  const result = await get(TODAY, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200) return null
  return (await new Response(result.stream).json()) as HealthToday
}

/** Today's numbers, or null before the phone has sent any today. */
export async function getCurrentToday() {
  const today = await getToday()
  // Or later: a phone east of the UK starts its day first
  return today && today.date >= londonDay(new Date()) ? today : null
}

async function readJson<T>(pathname: string, localFile: string) {
  if (savesToFile()) {
    const text = await readFile(localFile, "utf8").catch(() => null)
    return text ? (JSON.parse(text) as T) : null
  }
  const result = await get(pathname, { access: "private", useCache: false })
  if (!result || result.statusCode !== 200) return null
  return (await new Response(result.stream).json()) as T
}

/** The finished days kept so far, oldest first. */
export async function getHistory(): Promise<Array<HealthDay>> {
  return (await readJson<Array<HealthDay>>(HISTORY, LOCAL_HISTORY)) ?? []
}

/**
 * Adds a delivery's finished days to the history. Most deliveries only repeat
 * days already kept, so it writes only when one is new or changed: about once
 * a day, as Blob's free tier counts writes.
 */
export async function saveHistory(days: Array<HealthDay>) {
  if (days.length === 0) return
  const kept = await getHistory()
  const byDate = new Map(kept.map((day) => [day.date, day]))
  const changed = days.filter(
    (day) => JSON.stringify(byDate.get(day.date)) !== JSON.stringify(day)
  )
  if (changed.length === 0) return
  for (const day of changed) byDate.set(day.date, day)
  const history = [...byDate.values()]
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .slice(-KEEP_DAYS)
  if (savesToFile()) {
    await mkdir(".health", { recursive: true })
    await writeFile(LOCAL_HISTORY, JSON.stringify(history))
    return
  }
  await put(HISTORY, JSON.stringify(history), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  })
}
