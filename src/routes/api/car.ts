import { createHash, timingSafeEqual } from "node:crypto"
import { createFileRoute } from "@tanstack/react-router"
import { get, list, put } from "@vercel/blob"

/**
 * Temporary: a catch-all for the OpenOBD iOS app's webhook, to learn what it
 * sends before building the car stats. The latest delivery of each payload
 * shape is kept in private Blob, and GET returns them, both with the bearer
 * token set in the app. To be replaced by the real webhook.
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

        const text = await request.text()
        let body: unknown = text
        try {
          body = JSON.parse(text)
        } catch {
          // Not JSON: kept as text, which is worth knowing too
        }
        const keys = topLevelKeys(body)
        const shape = shapeOf(body, keys)
        const contentType = request.headers.get("content-type") ?? "none"
        // Keys and sizes only: the values include where the car is
        console.log(
          `Car: shape ${shape}, ${contentType}, ${text.length} bytes, ` +
            `keys ${keys.join(",") || "(none)"}`
        )

        // Live values may come every few seconds: one write a minute per shape
        // keeps inside Blob's free tier
        const now = Date.now()
        if (now - (savedAt.get(shape) ?? 0) >= SAVE_EVERY) {
          savedAt.set(shape, now)
          // Only these: Vercel's `forwarded` header carries the authorization
          // header, token and all
          const headers = Object.fromEntries(
            [...request.headers].filter(([name]) => KEEP_HEADERS.has(name))
          )
          const sample = {
            receivedAt: new Date(now).toISOString(),
            method: request.method,
            contentType,
            headers,
            body,
          }
          await put(`${PREFIX}${shape}.json`, JSON.stringify(sample), {
            access: "private",
            addRandomSuffix: false,
            allowOverwrite: true,
            contentType: "application/json",
          })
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
        const { blobs } = await list({ prefix: PREFIX })
        const samples = await Promise.all(
          blobs.map(async ({ pathname }) => {
            const result = await get(pathname, {
              access: "private",
              useCache: false,
            })
            if (!result || result.statusCode !== 200) return null
            return {
              shape: pathname.slice(PREFIX.length, -".json".length),
              ...(await new Response(result.stream).json()),
            }
          })
        )
        return Response.json(samples.filter(Boolean), {
          headers: { "Cache-Control": "no-store" },
        })
      },
    },
  },
})

const PREFIX = "car/capture/"
const SAVE_EVERY = 60_000
const KEEP_HEADERS = new Set([
  "accept",
  "content-encoding",
  "content-length",
  "content-type",
  "user-agent",
])
// Per instance, so a few extra writes when there are several: fine for now
const savedAt = new Map<string, number>()

/** The header's scheme, if it's a known one: never the rest, which is secret. */
const scheme = (auth: string) =>
  /^(Bearer|Basic) /i.test(auth) ? auth.split(" ")[0] : "none"

const topLevelKeys = (body: unknown) =>
  body && typeof body === "object" && !Array.isArray(body)
    ? Object.keys(body).toSorted()
    : []

/** The same 8 characters for every payload with the same keys and type. */
function shapeOf(body: unknown, keys: Array<string>) {
  const record = (keys.length ? body : {}) as Record<string, unknown>
  const kind = record.type ?? record.event ?? ""
  const base = Array.isArray(body) ? "array" : keys.join(",") || typeof body
  return createHash("sha256")
    .update(`${String(kind)}|${base}`)
    .digest("hex")
    .slice(0, 8)
}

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
