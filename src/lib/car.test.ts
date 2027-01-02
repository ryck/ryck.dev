import { describe, expect, it } from "vitest"
import { addTrip, carStats, parseTrip } from "@/lib/car"

const START = 1798898400 // 2027-01-02 14:00:00 UTC, a Saturday

/** Readings every second: speed, rpm and coolant, as OpenOBD sends them. */
function samples(seconds: number, speed: (s: number) => number) {
  return Array.from({ length: seconds }, (_, s) => [
    { t: START + s, pid_key: "speed", value: speed(s) },
    { t: START + s, pid_key: "rpm", value: 1500 },
    { t: START + s, pid_key: "coolantTemp", value: Math.min(50 + s, 90) },
  ]).flat()
}

const trip = (overrides: Record<string, unknown> = {}) => ({
  source: "openobd",
  type: "trip",
  vehicle: { name: "Volkswagen" },
  id: 4,
  started_at: "2027-01-02T14:00:00.000Z",
  started_at_unix: START,
  duration_s: 120,
  distance_km: 1.5,
  avg_speed_kmh: 45,
  max_speed_kmh: 255,
  avg_rpm: 1500,
  max_rpm: 1500,
  max_coolant_c: 90,
  route: [{ lat: 51.5, lon: -0.1, t: START }],
  route_gpx: "<gpx>…</gpx>",
  samples: [
    ...samples(121, (s) => (s < 60 ? 0 : 40)),
    { t: START + 30, pid_key: "speed", value: 255 },
    { t: START + 10, pid_key: "batteryVoltage", value: 12.1 },
    { t: START + 20, pid_key: "batteryVoltage", value: 14.4 },
    { t: START + 25, pid_key: "batteryVoltage", value: 0 },
  ],
  ...overrides,
})

describe("parseTrip", () => {
  it("keeps the totals and never the route", () => {
    const kept = parseTrip(trip())
    expect(kept).toMatchObject({
      id: 4,
      vehicle: "Volkswagen",
      durationS: 120,
      distanceKm: 1.5,
      maxRpm: 1500,
      maxCoolantC: 90,
    })
    const text = JSON.stringify(kept)
    expect(text).not.toMatch(/route|lat|lon|gpx/)
  })

  it("leaves out misread speeds of 255", () => {
    expect(parseTrip(trip())?.topSpeedKmh).toBe(40)
  })

  it("adds up the minutes in each band", () => {
    const kept = parseTrip(trip())
    // A minute stopped, a minute at 30–50, with the misread left out
    expect(kept?.speedMinutes).toEqual([1, 0, 1, 0, 0, 0])
    expect(kept?.rpmMinutes).toEqual([0, 2, 0, 0])
  })

  it("times the warm-up from a cold start, and ignores a 0 V battery", () => {
    const kept = parseTrip(trip())
    expect(kept?.warmUpMinutes).toBe(0.5)
    expect([kept?.batteryMinV, kept?.batteryMaxV]).toEqual([12.1, 14.4])
  })

  it("has no warm-up when the engine started warm", () => {
    const warm = trip({
      samples: [{ t: START, pid_key: "coolantTemp", value: 85 }],
    })
    expect(parseTrip(warm)?.warmUpMinutes).toBeNull()
  })

  it("is null for other messages", () => {
    expect(parseTrip({ type: "test", source: "openobd" })).toBeNull()
    expect(parseTrip(trip({ id: undefined }))).toBeNull()
  })
})

describe("addTrip", () => {
  it("keeps a trip sent twice once", () => {
    const kept = parseTrip(trip())!
    expect(addTrip(addTrip([], kept), kept)).toHaveLength(1)
    const other = parseTrip(trip({ id: 5 }))!
    expect(addTrip([kept], other)).toHaveLength(2)
  })
})

describe("carStats", () => {
  const now = new Date("2027-01-20T12:00:00Z")

  it("is null before the first trip", () => {
    expect(carStats([], now)).toBeNull()
  })

  it("adds up the trips, by month, weekday and UK hour", () => {
    const trips = [
      parseTrip(trip())!,
      parseTrip(
        trip({ id: 5, started_at: "2026-12-07T08:30:00.000Z", distance_km: 10 })
      )!,
    ]
    const stats = carStats(trips, now)!
    expect(stats).toMatchObject({
      trips: 2,
      distanceKm: 11.5,
      since: "Dec 2026",
      topSpeedKmh: 40,
      coldStarts: 2,
      warmUpMinutes: 0.5,
    })
    expect(stats.months).toHaveLength(12)
    expect(stats.months.at(-1)).toEqual({ label: "Jan 27", value: 1.5 })
    expect(stats.months.at(-2)).toEqual({ label: "Dec 26", value: 10 })
    expect(stats.weekdays.find(({ label }) => label === "Sat")?.value).toBe(1)
    expect(stats.weekdays.find(({ label }) => label === "Mon")?.value).toBe(1)
    expect(stats.hours[14].value).toBe(1)
    expect(stats.hours[8].value).toBe(1)
    expect(stats.speedBands[0]).toEqual({ label: "Stopped", value: 2 })
  })
})
