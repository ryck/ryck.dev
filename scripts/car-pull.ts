/**
 * Copies the car's trips from the live site into .car/trips.json, where
 * `pnpm dev` reads them, as the phone can't reach the dev server. Trips are
 * kept without their GPS route, so none is copied.
 *
 *   pnpm car:pull
 *
 * Needs CAR_WEBHOOK_TOKEN in .env.local: the trips are private.
 */
import { mkdir, writeFile } from "node:fs/promises"
import { site } from "../src/content/site.ts"
import type { CarTrip } from "../src/lib/car.ts"

const FILE = ".car/trips.json"
const token = process.env.CAR_WEBHOOK_TOKEN
if (!token) {
  console.error("Missing CAR_WEBHOOK_TOKEN in .env.local")
  process.exit(1)
}

const response = await fetch(`${site.url}/api/car`, {
  headers: { Authorization: `Bearer ${token}` },
})
if (!response.ok) {
  console.error(`${site.url}/api/car: ${response.status}`)
  process.exit(1)
}
const { trips } = (await response.json()) as { trips?: Array<CarTrip> }
if (!trips?.length) {
  console.log("Nothing to pull: no trips kept yet.")
  process.exit(0)
}

await mkdir(".car", { recursive: true })
await writeFile(FILE, JSON.stringify(trips, null, 2))

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/London",
})
const km = trips.reduce((total, trip) => total + trip.distanceKm, 0)
console.log(
  `Pulled ${trips.length} ${trips.length === 1 ? "trip" : "trips"} ` +
    `(${km.toFixed(1)} km, ${day.format(new Date(trips[0].startedAt))} to ` +
    `${day.format(new Date(trips.at(-1)!.startedAt))}) from ${site.url} into ${FILE}`
)
