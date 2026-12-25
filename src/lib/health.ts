import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

/** Converts a HealthKit value to the unit the page shows. */
type Metric = { id: string; convert?: (value: number) => number }

// Daily totals and averages, by HealthKit's identifier for each
const dailyMetrics = {
  steps: { id: "HKQuantityTypeIdentifierStepCount" },
  distanceKm: {
    id: "HKQuantityTypeIdentifierDistanceWalkingRunning",
    convert: (meters) => meters / 1000,
  },
  activeEnergyKcal: { id: "HKQuantityTypeIdentifierActiveEnergyBurned" },
  basalEnergyKcal: { id: "HKQuantityTypeIdentifierBasalEnergyBurned" },
  totalEnergyKcal: { id: "derived.totalEnergyBurned" },
  exerciseMinutes: { id: "HKQuantityTypeIdentifierAppleExerciseTime" },
  flightsClimbed: { id: "HKQuantityTypeIdentifierFlightsClimbed" },
  daylightMinutes: { id: "HKQuantityTypeIdentifierTimeInDaylight" },
  walkingSpeedKmh: {
    id: "HKQuantityTypeIdentifierWalkingSpeed",
    convert: (metersPerSecond) => metersPerSecond * 3.6,
  },
  stepLengthCm: {
    id: "HKQuantityTypeIdentifierWalkingStepLength",
    convert: (meters) => meters * 100,
  },
  // Percentages come as fractions: 0.98 is 98%
  walkingAsymmetryPercent: {
    id: "HKQuantityTypeIdentifierWalkingAsymmetryPercentage",
    convert: (fraction) => fraction * 100,
  },
  heartRate: { id: "HKQuantityTypeIdentifierHeartRate" },
  restingHeartRate: { id: "HKQuantityTypeIdentifierRestingHeartRate" },
  walkingHeartRate: { id: "HKQuantityTypeIdentifierWalkingHeartRateAverage" },
  heartRateVariability: {
    id: "HKQuantityTypeIdentifierHeartRateVariabilitySDNN",
  },
  bloodOxygenPercent: {
    id: "HKQuantityTypeIdentifierOxygenSaturation",
    convert: (fraction) => fraction * 100,
  },
} satisfies Record<string, Metric>

// Measured while asleep, so they belong to a night rather than a day
const nightMetrics = {
  respiratoryRate: { id: "HKQuantityTypeIdentifierRespiratoryRate" },
  wristTemperature: {
    id: "HKQuantityTypeIdentifierAppleSleepingWristTemperature",
  },
  breathingDisturbances: {
    id: "HKQuantityTypeIdentifierAppleSleepingBreathingDisturbances",
  },
} satisfies Record<string, Metric>

export type HealthMetric = keyof typeof dailyMetrics
export type NightMetric = keyof typeof nightMetrics

/** One day of Apple Health numbers, from the Health Data Export app. */
export type HealthToday = {
  /** The day the numbers are for, in London: "2026-11-15". */
  date: string
  /** When the phone sent them. */
  updatedAt: string
  /** Each metric the phone measured today, in the unit its name ends with. */
  metrics: Partial<Record<HealthMetric, number>>
  /** Last night's sleep, if it ended today. */
  sleep: {
    start: string
    end: string
    minutes: number
    deepMinutes: number
    remMinutes: number
    coreMinutes: number
    awakeMinutes: number
    /** Average while asleep. */
    heartRate: number | null
    metrics: Partial<Record<NightMetric, number>>
  } | null
}

type DataPoint = {
  timestamp: string
  start_date: string
  end_date: string
  value: number
}
type ExportMetric = { id: string; data_points: Array<DataPoint> }
type SleepSummary = {
  session_start: string
  session_end: string
  total_sleep_seconds: number
  deep_seconds: number
  rem_seconds: number
  core_seconds: number
  awake_seconds: number
  heart_rate_samples?: Array<{ value: number }>
}
type HealthExport = {
  export_date: string
  /** The phone's days the export covers, from its midnight to its 23:59:59 */
  date_range?: { start: string; end: string }
  test?: boolean
  metrics: Array<ExportMetric>
  sleep_summaries?: Array<SleepSummary>
}

// en-CA writes dates as YYYY-MM-DD
const londonDays = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/London",
})

/** The day an instant falls on in London, like "2026-11-15". */
export function londonDay(date: Date | string) {
  return londonDays.format(new Date(date))
}

/** The day a number of days after another, like "2026-11-14" plus 1. */
export function addDays(date: string, days: number) {
  // At noon, so no clock change can tip it into the next or previous day
  const noon = new Date(`${date}T12:00:00Z`)
  noon.setUTCDate(noon.getUTCDate() + days)
  return noon.toISOString().slice(0, 10)
}

/** Whole days from one day to a later one: 1 from "2026-11-14" to "2026-11-15". */
export function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) /
      86_400_000
  )
}

const minutes = (seconds: number) => Math.round(seconds / 60)

/** The metrics with a matching data point, converted. */
function pick<Key extends string>(
  definitions: Record<Key, Metric>,
  metrics: Array<ExportMetric>,
  matches: (point: DataPoint) => boolean
) {
  const values: Partial<Record<Key, number>> = {}
  for (const [key, { id, convert }] of Object.entries<Metric>(definitions)) {
    const point = metrics
      .find((metric) => metric.id === id)
      ?.data_points.findLast(matches)
    if (point) values[key as Key] = convert ? convert(point.value) : point.value
  }
  return values
}

const HALF_DAY = 12 * 60 * 60 * 1000

/**
 * The phone's day for a daily total. Each is stamped at the phone's midnight,
 * which is 23:00 the day before in UTC an hour east of the UK: half a day
 * later is always the right date, wherever the phone is.
 */
export function pointDay({ timestamp }: Pick<DataPoint, "timestamp">) {
  return new Date(Date.parse(timestamp) + HALF_DAY).toISOString().slice(0, 10)
}

/**
 * The phone's today: the last day the export covers, which ends at its
 * 23:59:59. Without the range, the export's day in London.
 */
function exportDay(data: HealthExport) {
  const end = data.date_range?.end
  return end
    ? new Date(Date.parse(end) - HALF_DAY).toISOString().slice(0, 10)
    : londonDay(data.export_date)
}

/** The delivery, or null for the app's test ping or anything else that isn't an export. */
function asExport(body: unknown) {
  const data = body as Partial<HealthExport> | null
  if (!data?.export_date || data.test || !Array.isArray(data.metrics)) {
    return null
  }
  return data as HealthExport
}

/** One day's numbers from a delivery, and the night that ended that day. */
function readDay(data: HealthExport, date: string) {
  const night = data.sleep_summaries?.findLast(
    (summary) => londonDay(summary.session_end) === date
  )
  return {
    metrics: pick(
      dailyMetrics,
      data.metrics,
      (point) => pointDay(point) === date
    ),
    sleep: night ? parseNight(night, data.metrics) : null,
  }
}

/**
 * The export's numbers for the day it was sent. Each export covers the past
 * week, one data point per day; null for the app's test ping or anything else
 * that isn't an export.
 */
export function parseHealthExport(body: unknown): HealthToday | null {
  const data = asExport(body)
  if (!data) return null
  const date = exportDay(data)
  return { date, updatedAt: data.export_date, ...readDay(data, date) }
}

/**
 * Whether an export has any of the day's numbers. One sent while the phone is
 * locked can have none, as iOS keeps Health data locked too; saved, it would
 * replace the last good numbers with nothing. Sleep isn't exported, so only
 * the metrics count.
 */
export function hasNumbers(today: HealthToday) {
  return Object.keys(today.metrics).length > 0
}

// The few metrics kept for each finished day, for the charts. Few on purpose:
// a day is a small row, and a year of them is a few kilobytes
const historyMetrics = [
  "steps",
  "exerciseMinutes",
  "activeEnergyKcal",
  "restingHeartRate",
  "heartRateVariability",
] as const satisfies ReadonlyArray<HealthMetric>

export type HistoryMetric = (typeof historyMetrics)[number]

/** A finished day as the charts keep it, in whole numbers. */
export type HealthDay = {
  /** "2026-11-14", in London */
  date: string
  sleepMinutes?: number
} & Partial<Record<HistoryMetric, number>>

/**
 * The days before the export's own, which are over, so their numbers won't
 * change much. Each delivery has the past week, so a missed one costs nothing.
 */
export function parseHealthDays(body: unknown): Array<HealthDay> {
  const data = asExport(body)
  if (!data) return []
  const today = exportDay(data)
  const dates = new Set(
    data.metrics.flatMap((metric) => metric.data_points.map(pointDay))
  )
  return (
    [...dates]
      .filter((date) => date < today)
      .toSorted()
      .map((date) => {
        const { metrics, sleep } = readDay(data, date)
        const day: HealthDay = { date }
        for (const key of historyMetrics) {
          const value = metrics[key]
          if (value != null) day[key] = Math.round(value)
        }
        if (sleep) day.sleepMinutes = sleep.minutes
        return day
      })
      // Days with nothing kept, like one with only a night's breathing rate
      .filter((day) => Object.keys(day).length > 1)
  )
}

function parseNight(night: SleepSummary, metrics: Array<ExportMetric>) {
  const heartRates = night.heart_rate_samples?.map(({ value }) => value) ?? []
  return {
    start: night.session_start,
    end: night.session_end,
    minutes: minutes(night.total_sleep_seconds),
    deepMinutes: minutes(night.deep_seconds),
    remMinutes: minutes(night.rem_seconds),
    coreMinutes: minutes(night.core_seconds),
    awakeMinutes: minutes(night.awake_seconds),
    heartRate: heartRates.length
      ? heartRates.reduce((sum, value) => sum + value, 0) / heartRates.length
      : null,
    // Readings that overlap the night, which can start before midnight
    metrics: pick(
      nightMetrics,
      metrics,
      (point) =>
        point.start_date <= night.session_end &&
        point.end_date >= night.session_start
    ),
  }
}

/** The latest numbers, and how old they were when they were served. */
export type LatestHealth = HealthToday & {
  /** 0 for today's numbers, 1 for yesterday's, in London. */
  daysAgo: number
}

const dayName = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

/** "Today", "Yesterday", or the day itself, like "Sun 15 Nov". */
export function healthDayLabel({ date, daysAgo }: LatestHealth) {
  if (daysAgo === 0) return "Today"
  if (daysAgo === 1) return "Yesterday"
  return dayName.format(new Date(`${date}T12:00:00Z`))
}

/** The command for a section showing them, like `health-export --yesterday`. */
export function healthDayCommand({ date, daysAgo }: LatestHealth) {
  if (daysAgo === 0) return "health-export --today"
  if (daysAgo === 1) return "health-export --yesterday"
  return `health-export --date ${date}`
}

/**
 * Every day from the first kept one through the last finished one, so a day
 * the phone sent nothing for shows as a gap in the charts, not as no day at
 * all. Those days have only their date.
 */
export function fillDays(days: Array<HealthDay>, through: string) {
  if (days.length === 0) return []
  const byDate = new Map(days.map((day) => [day.date, day]))
  const first = days[0].date
  return Array.from({ length: daysBetween(first, through) + 1 }, (_, index) => {
    const date = addDays(first, index)
    return byDate.get(date) ?? { date }
  })
}

/**
 * The latest health numbers, or null before the phone has sent any. Usually
 * today's; after a day without exports, or after midnight before the first
 * one, the last ones sent, with how many days old they are.
 */
export const getHealthStats = createServerFn({ method: "GET" }).handler(
  async (): Promise<LatestHealth | null> => {
    // Exports arrive hourly, so visitors can share one answer for a while
    setResponseHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=300"
    )
    try {
      // Imported here so the Blob and file system code stays on the server
      const { getToday, tagHealthResponse } = await import("@/lib/health-store")
      // Pages showing these numbers are cleared from the CDN on each export
      await tagHealthResponse()
      const latest = await getToday()
      if (!latest) return null
      return {
        ...latest,
        // Not below 0: a phone east of the UK starts its day first
        daysAgo: Math.max(0, daysBetween(latest.date, londonDay(new Date()))),
      }
    } catch (error) {
      console.error("Health: couldn't read today's numbers", error)
      return null
    }
  }
)

/**
 * The finished days in the last 30, oldest first, with a date-only entry for
 * each day nothing was kept; empty if none yet.
 */
export const getHealthHistory = createServerFn({ method: "GET" }).handler(
  async (): Promise<Array<HealthDay>> => {
    setResponseHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=300"
    )
    try {
      const { getHistory, tagHealthResponse } =
        await import("@/lib/health-store")
      await tagHealthResponse()
      const today = londonDay(new Date())
      const since = addDays(today, -30)
      const kept = (await getHistory()).filter(({ date }) => date >= since)
      return fillDays(kept, addDays(today, -1))
    } catch (error) {
      console.error("Health: couldn't read the history", error)
      return []
    }
  }
)
