import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

/**
 * The car, from the OpenOBD iOS app reading it through an OBD adapter. At the
 * end of each trip the app sends its totals and readings to /api/car; each is
 * kept as a summary, and the pages only ever see totals across trips. The
 * GPS route the app can send is dropped on arrival, and no trip's times are
 * shown: charts by hour and weekday at most.
 */

/** One trip as kept: no route, and the readings boiled down to a digest. */
export type CarTrip = {
  /** OpenOBD's own, so a trip it sends again isn't counted twice */
  id: number
  vehicle: string
  startedAt: string
  durationS: number
  distanceKm: number
  avgSpeedKmh: number
  /** From the readings, leaving out misreads; null without any */
  topSpeedKmh: number | null
  avgRpm: number
  maxRpm: number | null
  maxCoolantC: number | null
  /** Minutes in each of SPEED_BANDS, in order */
  speedMinutes: Array<number>
  /** Minutes in each of RPM_BANDS, in order */
  rpmMinutes: Array<number>
  /** Minutes to reach WARM_C from a cold start; null if it started warm or never got there */
  warmUpMinutes: number | null
  batteryMinV: number | null
  batteryMaxV: number | null
}

// Each band runs from its number up to the next one's
export const SPEED_BANDS = [
  { label: "Stopped", from: 0 },
  { label: "1–30", from: 1 },
  { label: "30–50", from: 30 },
  { label: "50–80", from: 50 },
  { label: "80–110", from: 80 },
  { label: "110+", from: 110 },
] as const
export const RPM_BANDS = [
  { label: "Under 1,000", from: 0 },
  { label: "1,000–2,000", from: 1000 },
  { label: "2,000–3,000", from: 2000 },
  { label: "3,000+", from: 3000 },
] as const

/** A speed the adapter reads when it gets no answer: 0xFF. */
const MISREAD_KMH = 255
/** The longest a reading counts for: longer gaps are missing data. */
const MAX_GAP_S = 5
/** Warm enough: most engines run at 85–95°C. */
const WARM_C = 80
/** Below this at the start, the engine was cold. */
const COLD_C = 60

type Sample = { t: number; pid_key: string; value: number }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const num = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null
const round = (value: number, digits = 1) =>
  Math.round(value * 10 ** digits) / 10 ** digits

function readings(samples: Array<Sample>, key: string) {
  return samples
    .filter((sample) => sample.pid_key === key)
    .toSorted((a, b) => a.t - b.t)
}

/** Which band a value falls in: the last one it reaches. */
function bandOf(bands: ReadonlyArray<{ from: number }>, value: number) {
  return bands.findLastIndex(({ from }) => value >= from)
}

/**
 * Minutes in each band: each reading counts until the next one of its kind,
 * up to MAX_GAP_S.
 */
export function bandMinutes(
  series: Array<Sample>,
  bands: ReadonlyArray<{ from: number }>
) {
  const seconds = bands.map(() => 0)
  series.forEach((sample, i) => {
    const next = series[i + 1]
    if (!next) return
    const band = bandOf(bands, sample.value)
    if (band >= 0) seconds[band] += Math.min(next.t - sample.t, MAX_GAP_S)
  })
  return seconds.map((s) => round(s / 60))
}

function warmUp(coolant: Array<Sample>, startUnix: number) {
  const first = coolant[0]
  if (!first || first.value >= COLD_C) return null
  const warm = coolant.find(({ value }) => value >= WARM_C)
  return warm ? round((warm.t - startUnix) / 60) : null
}

function asSamples(value: unknown): Array<Sample> {
  if (!Array.isArray(value)) return []
  return value.filter(
    (sample): sample is Sample =>
      isRecord(sample) &&
      num(sample.t) !== null &&
      typeof sample.pid_key === "string" &&
      num(sample.value) !== null
  )
}

const maxOf = (values: Array<number>) =>
  values.length ? Math.max(...values) : null
const minOf = (values: Array<number>) =>
  values.length ? Math.min(...values) : null

/** A trip message from OpenOBD as kept, or null for any other message. */
export function parseTrip(body: unknown): CarTrip | null {
  if (!isRecord(body) || body.type !== "trip") return null
  const id = num(body.id)
  const startedAt = typeof body.started_at === "string" ? body.started_at : null
  const durationS = num(body.duration_s)
  const distanceKm = num(body.distance_km)
  if (id === null || !startedAt || durationS === null || distanceKm === null)
    return null

  const samples = asSamples(body.samples)
  const speed = readings(samples, "speed").filter(
    ({ value }) => value < MISREAD_KMH
  )
  const rpm = readings(samples, "rpm")
  const coolant = readings(samples, "coolantTemp")
  // 0 V is no answer, not a flat battery
  const battery = readings(samples, "batteryVoltage")
    .map(({ value }) => value)
    .filter((volts) => volts > 0)
  const startUnix = num(body.started_at_unix) ?? Date.parse(startedAt) / 1000

  return {
    id,
    vehicle:
      isRecord(body.vehicle) && typeof body.vehicle.name === "string"
        ? body.vehicle.name
        : "Car",
    startedAt,
    durationS,
    distanceKm: round(distanceKm, 3),
    avgSpeedKmh: round(num(body.avg_speed_kmh) ?? 0),
    topSpeedKmh: maxOf(speed.map(({ value }) => value)),
    avgRpm: Math.round(num(body.avg_rpm) ?? 0),
    maxRpm: maxOf(rpm.map(({ value }) => value)) ?? num(body.max_rpm),
    maxCoolantC:
      maxOf(coolant.map(({ value }) => value)) ?? num(body.max_coolant_c),
    speedMinutes: bandMinutes(speed, SPEED_BANDS),
    rpmMinutes: bandMinutes(rpm, RPM_BANDS),
    warmUpMinutes: warmUp(coolant, startUnix),
    batteryMinV: minOf(battery),
    batteryMaxV: maxOf(battery),
  }
}

/** Keeps a trip once: one sent again replaces the copy already kept. */
export function addTrip(trips: Array<CarTrip>, trip: CarTrip) {
  return [...trips.filter(({ id }) => id !== trip.id), trip].toSorted((a, b) =>
    a.startedAt.localeCompare(b.startedAt)
  )
}

export type Bar = { label: string; value: number }

/** Totals across every trip: all a page ever gets. */
export type CarStats = {
  vehicle: string
  /** The month of the first trip, like "Jan 2027" */
  since: string
  trips: number
  distanceKm: number
  drivingHours: number
  avgTripKm: number
  avgTripMinutes: number
  avgSpeedKmh: number
  topSpeedKmh: number | null
  maxRpm: number | null
  maxCoolantC: number | null
  /** Km in each of the last 12 months, oldest first */
  months: Array<Bar>
  /** Trips by the weekday they started, Monday first */
  weekdays: Array<Bar>
  /** Trips by the hour they started, 00 to 23 */
  hours: Array<Bar>
  /** Minutes in each speed and rpm band, across every trip */
  speedBands: Array<Bar>
  rpmBands: Array<Bar>
  /** The median warm-up from a cold start, and how many cold starts */
  warmUpMinutes: number | null
  coldStarts: number
  batteryMinV: number | null
  batteryMaxV: number | null
}

const london = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...options })
const monthLabel = london({ month: "short", year: "2-digit" })
const sinceLabel = london({ month: "short", year: "numeric" })
const weekdayOf = london({ weekday: "short" })
const hourOf = london({ hour: "2-digit", hourCycle: "h23" })

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

const sum = (values: Array<number>) =>
  values.reduce((total, value) => total + value, 0)

function median(values: Array<number>) {
  if (values.length === 0) return null
  const sorted = values.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : round((sorted[middle - 1] + sorted[middle]) / 2)
}

/** The last 12 months to `now`'s, as labels like "Jan 27", oldest first. */
function lastMonths(now: Date) {
  return Array.from({ length: 12 }, (_, i) => {
    // Mid-month, so no time zone tips it into the next or previous one
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 15)
    )
    return monthLabel.format(date)
  })
}

function bandTotals(
  trips: Array<CarTrip>,
  bands: ReadonlyArray<{ label: string }>,
  pick: (trip: CarTrip) => Array<number>
) {
  return bands.map(({ label }, i) => ({
    label,
    value: Math.round(sum(trips.map((trip) => pick(trip)[i] ?? 0))),
  }))
}

/** The totals for the pages, or null before the first trip. */
export function carStats(trips: Array<CarTrip>, now: Date): CarStats | null {
  if (trips.length === 0) return null
  const sorted = trips.toSorted((a, b) =>
    a.startedAt.localeCompare(b.startedAt)
  )
  const distanceKm = sum(sorted.map((trip) => trip.distanceKm))
  const seconds = sum(sorted.map(({ durationS }) => durationS))

  const months = lastMonths(now).map((label) => ({ label, value: 0 }))
  const weekdays = WEEKDAYS.map((label) => ({ label, value: 0 }))
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    label: String(hour).padStart(2, "0"),
    value: 0,
  }))
  for (const trip of sorted) {
    const start = new Date(trip.startedAt)
    const month = months.find(({ label }) => label === monthLabel.format(start))
    if (month) month.value += trip.distanceKm
    const weekday = weekdays.find(
      ({ label }) => label === weekdayOf.format(start)
    )
    if (weekday) weekday.value += 1
    hours[Number(hourOf.format(start)) % 24].value += 1
  }

  const warmUps = sorted
    .map(({ warmUpMinutes }) => warmUpMinutes)
    .filter((minutes): minutes is number => minutes !== null)

  return {
    vehicle: sorted.at(-1)?.vehicle ?? "Car",
    since: sinceLabel.format(new Date(sorted[0].startedAt)),
    trips: sorted.length,
    distanceKm: round(distanceKm),
    drivingHours: round(seconds / 3600),
    avgTripKm: round(distanceKm / sorted.length),
    avgTripMinutes: Math.round(seconds / 60 / sorted.length),
    avgSpeedKmh: seconds ? round(distanceKm / (seconds / 3600)) : 0,
    topSpeedKmh: maxOf(sorted.flatMap(({ topSpeedKmh }) => topSpeedKmh ?? [])),
    maxRpm: maxOf(sorted.flatMap(({ maxRpm }) => maxRpm ?? [])),
    maxCoolantC: maxOf(sorted.flatMap(({ maxCoolantC }) => maxCoolantC ?? [])),
    months: months.map((month) => ({ ...month, value: round(month.value) })),
    weekdays,
    hours,
    speedBands: bandTotals(sorted, SPEED_BANDS, (trip) => trip.speedMinutes),
    rpmBands: bandTotals(sorted, RPM_BANDS, (trip) => trip.rpmMinutes),
    warmUpMinutes: median(warmUps),
    coldStarts: warmUps.length,
    batteryMinV: minOf(sorted.flatMap(({ batteryMinV }) => batteryMinV ?? [])),
    batteryMaxV: maxOf(sorted.flatMap(({ batteryMaxV }) => batteryMaxV ?? [])),
  }
}

/** The car's totals, or null before the first trip. Never the trips. */
export const getCarStats = createServerFn({ method: "GET" }).handler(
  async (): Promise<CarStats | null> => {
    // Trips arrive a few times a day at most, and each clears the cache
    setResponseHeader(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=86400"
    )
    try {
      // Imported here so the Blob and file system code stays on the server
      const { getTrips, tagCarResponse } = await import("@/lib/car-store")
      await tagCarResponse()
      return carStats(await getTrips(), new Date())
    } catch (error) {
      console.error("Car: couldn't read the trips", error)
      return null
    }
  }
)
