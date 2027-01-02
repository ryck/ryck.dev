import { createHash, timingSafeEqual } from "node:crypto"
import { createFileRoute } from "@tanstack/react-router"
import { get, list, put } from "@vercel/blob"
import { parseTrip } from "@/lib/car"
import { clearCarCache, getTrips, saveTrip } from "@/lib/car-store"

/**
 * Webhook for the OpenOBD iOS app, with the bearer token set in the app. A
 * trip is kept as a summary, without its GPS route (lib/car). Its test
 * message is accepted and dropped. Any other kind of message, like live
 * values or fault codes, keeps its latest sample, with anything about where
 * the car is removed, so its format can be learnt later. GET, with the same
 * token, returns the trips kept and those samples, for `pnpm car:pull`.
 */
export const Route = createFileRoute("/api/car")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkToken(request)
        if (denied) {
          // The header's form, never its value: the right one is "Bearer "
          // and 64 hex characters, 71 in all
          const auth = request.headers.get("authorization")
          console.warn(
            `Car: delivery refused (${denied.status}), authorization ` +
              (auth
                ? `${auth.split(" ").length} words, scheme ${scheme(auth)}, ${auth.length} chars`
                : "missing")
          )
          return denied
        }

        let body: unknown
        try {
          body = await request.json()
        } catch {
          return new Response("Expected a JSON body", { status: 400 })
        }
        const type = typeOf(body)

        if (type === "trip") {
          const trip = parseTrip(body)
          if (!trip) return new Response("Not a trip", { status: 400 })
          await saveTrip(trip)
          await clearCarCache()
          // Its id only: the trip's times and numbers stay out of the logs
          console.log(`Car: trip ${trip.id} kept`)
        } else if (type === "test") {
          console.log("Car: test message")
        } else {
          console.log(`Car: ${type} message, keys ${keysOf(body)}`)
          await keepSample(type, body)
        }
        // 200, as Home Assistant's webhooks answer: the app is made for those
        return new Response(null, { status: 200 })
      },
      GET: async ({ request }) => {
        const denied = checkToken(request)
        if (denied) {
          console.warn(`Car: GET refused (${denied.status})`)
          return denied
        }
        return Response.json(
          { trips: await getTrips(), samples: await getSamples() },
          {
            headers: { "Cache-Control": "no-store" },
          }
        )
      },
    },
  },
})

const PREFIX = "car/capture/"
const SAVE_EVERY = 60_000
// Per instance, so a few extra writes when there are several: fine
const savedAt = new Map<string, number>()
// Anything that says where the car is or has been
const LOCATION_KEYS = new Set([
  "route",
  "route_gpx",
  "lat",
  "lon",
  "lng",
  "latitude",
  "longitude",
  "location",
  "gps",
])

/** The message's type, as a safe file name, like "trip". */
function typeOf(body: unknown) {
  const type =
    body && typeof body === "object" && "type" in body ? body.type : null
  return typeof type === "string" && /^[a-z0-9_-]{1,32}$/i.test(type)
    ? type.toLowerCase()
    : "unknown"
}

const keysOf = (body: unknown) =>
  body && typeof body === "object" && !Array.isArray(body)
    ? Object.keys(body).toSorted().join(",")
    : "(none)"

/** A copy with every location key removed, at any depth. */
function withoutLocation(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutLocation)
  if (!value || typeof value !== "object") return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !LOCATION_KEYS.has(key.toLowerCase()))
      .map(([key, inner]) => [key, withoutLocation(inner)])
  )
}

/**
 * The latest message of a kind, without location. Live values may come every
 * few seconds: one write a minute per kind keeps inside Blob's free tier.
 */
async function keepSample(type: string, body: unknown) {
  const now = Date.now()
  if (now - (savedAt.get(type) ?? 0) < SAVE_EVERY) return
  savedAt.set(type, now)
  const sample = {
    receivedAt: new Date(now).toISOString(),
    body: withoutLocation(body),
  }
  try {
    await put(`${PREFIX}${type}.json`, JSON.stringify(sample), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    })
  } catch (error) {
    // A lost sample is no reason to make the app send it again
    console.error(`Car: couldn't keep the ${type} sample`, error)
  }
}

/** The samples kept; none in dev without a Blob store. */
async function getSamples() {
  try {
    const { blobs } = await list({ prefix: PREFIX })
    const samples = await Promise.all(
      blobs.map(async ({ pathname }) => {
        const result = await get(pathname, {
          access: "private",
          useCache: false,
        })
        if (!result || result.statusCode !== 200) return null
        return await new Response(result.stream).json()
      })
    )
    return samples.filter(Boolean)
  } catch (error) {
    console.warn("Car: couldn't list the samples", error)
    return []
  }
}

/** The header's scheme, if it's a known one: never the rest, which is secret. */
const scheme = (auth: string) =>
  /^(Bearer|Basic) /i.test(auth) ? auth.split(" ")[0] : "none"

// Hashed first so both sides have the same length, as timingSafeEqual needs
const digest = (value: string) => createHash("sha256").update(value).digest()

/** A response to send back when the bearer token is missing or wrong. */
function checkToken(request: Request) {
  const token = process.env.CAR_WEBHOOK_TOKEN
  if (!token) {
    console.warn("Car: missing CAR_WEBHOOK_TOKEN")
    return new Response("Not configured", { status: 503 })
  }
  const header = request.headers.get("authorization") ?? ""
  if (!timingSafeEqual(digest(header), digest(`Bearer ${token}`))) {
    return new Response("Unauthorized", { status: 401 })
  }
  return null
}
