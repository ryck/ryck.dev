import { describe, expect, it } from "vitest"
import {
  addDays,
  daysBetween,
  fillDays,
  hasNumbers,
  healthDayCommand,
  healthDayLabel,
  londonDay,
  parseHealthDays,
  parseHealthExport,
  pointDay,
} from "@/lib/health"

// Shaped like a Health Data Export delivery (daily totals for the past week),
// trimmed to two days and with made-up numbers
const point = (day: string, value: number) => ({
  timestamp: `${day}T00:00:00Z`,
  start_date: `${day}T00:00:00Z`,
  end_date: `${day}T00:00:00Z`,
  unit: "count",
  value,
  provenance: "reported",
})

const metric = (id: string, values: Record<string, number>) => ({
  id,
  aggregation_level: "daily",
  data_points: Object.entries(values).map(([day, value]) => point(day, value)),
})

const delivery = {
  export_date: "2026-11-15T12:08:37Z",
  date_range: {
    days: 7,
    start: "2026-11-09T00:00:00Z",
    end: "2026-11-15T23:59:59Z",
  },
  metrics: [
    metric("HKQuantityTypeIdentifierStepCount", {
      "2026-11-14": 8432,
      "2026-11-15": 1005,
    }),
    metric("HKQuantityTypeIdentifierDistanceWalkingRunning", {
      "2026-11-14": 6120.4,
      "2026-11-15": 732.3,
    }),
    metric("HKQuantityTypeIdentifierActiveEnergyBurned", {
      "2026-11-15": 129.198,
    }),
    metric("HKQuantityTypeIdentifierAppleExerciseTime", { "2026-11-15": 3 }),
    metric("HKQuantityTypeIdentifierRestingHeartRate", { "2026-11-15": 61 }),
    metric("HKQuantityTypeIdentifierHeartRateVariabilitySDNN", {
      "2026-11-15": 42.6,
    }),
    metric("HKQuantityTypeIdentifierOxygenSaturation", { "2026-11-15": 0.975 }),
    metric("HKQuantityTypeIdentifierWalkingSpeed", { "2026-11-15": 1.25 }),
    // Overnight readings: stamped with when they started, often before midnight
    {
      id: "HKQuantityTypeIdentifierAppleSleepingWristTemperature",
      data_points: [
        {
          timestamp: "2026-11-14T00:00:00Z",
          start_date: "2026-11-14T23:45:00Z",
          end_date: "2026-11-15T07:00:00Z",
          value: 35.6,
        },
      ],
    },
    {
      id: "HKQuantityTypeIdentifierRespiratoryRate",
      data_points: [
        {
          timestamp: "2026-11-13T00:00:00Z",
          start_date: "2026-11-13T23:20:00Z",
          end_date: "2026-11-14T06:50:00Z",
          value: 13.9,
        },
      ],
    },
  ],
  category_metrics: [],
  sleep_summaries: [
    {
      session_start: "2026-11-13T23:10:00Z",
      session_end: "2026-11-14T07:05:00Z",
      total_sleep_seconds: 26_400,
      deep_seconds: 2400,
      rem_seconds: 6000,
      core_seconds: 18_000,
      awake_seconds: 600,
    },
    {
      session_start: "2026-11-14T23:30:00Z",
      session_end: "2026-11-15T07:15:00Z",
      total_sleep_seconds: 25_230,
      deep_seconds: 1950,
      rem_seconds: 5970,
      core_seconds: 17_310,
      awake_seconds: 1200,
      heart_rate_samples: [{ value: 56 }, { value: 60 }],
    },
  ],
  workouts: [],
  metadata: { aggregation_level: "daily", export_format: "json" },
}

describe("parseHealthExport", () => {
  it("picks the day the export was sent", () => {
    expect(parseHealthExport(delivery)).toEqual({
      date: "2026-11-15",
      updatedAt: "2026-11-15T12:08:37Z",
      metrics: {
        steps: 1005,
        distanceKm: 0.7323,
        activeEnergyKcal: 129.198,
        exerciseMinutes: 3,
        restingHeartRate: 61,
        heartRateVariability: 42.6,
        bloodOxygenPercent: 97.5,
        walkingSpeedKmh: 4.5,
      },
      sleep: {
        start: "2026-11-14T23:30:00Z",
        end: "2026-11-15T07:15:00Z",
        minutes: 421,
        deepMinutes: 33,
        remMinutes: 100,
        coreMinutes: 289,
        awakeMinutes: 20,
        heartRate: 58,
        // Only the readings from that night, not the one before
        metrics: { wristTemperature: 35.6 },
      },
    })
  })

  it("leaves out metrics and sleep with nothing for that day", () => {
    const today = parseHealthExport({
      ...delivery,
      export_date: "2026-11-14T21:00:00Z",
      date_range: { ...delivery.date_range, end: "2026-11-14T23:59:59Z" },
    })
    expect(today?.metrics).toEqual({ steps: 8432, distanceKm: 6.1204 })
    expect(today?.sleep).toMatchObject({
      minutes: 440,
      heartRate: null,
      metrics: { respiratoryRate: 13.9 },
    })
  })

  it("ignores the app's test ping and anything that isn't an export", () => {
    const ping = {
      test: true,
      export_date: "2026-11-15T12:04:53Z",
      metrics: [],
      category_metrics: [],
      workouts: [],
    }
    expect(parseHealthExport(ping)).toBeNull()
    expect(parseHealthExport(null)).toBeNull()
    expect(parseHealthExport({ hello: 1 })).toBeNull()
  })
})

describe("a phone an hour east of the UK", () => {
  // As the app sent it on Christmas morning: each day stamped at the phone's
  // midnight, 23:00 the day before in UTC
  const east = {
    export_date: "2026-12-25T09:49:08Z",
    date_range: {
      days: 7,
      start: "2026-12-18T23:00:00Z",
      end: "2026-12-25T22:59:59Z",
    },
    metrics: [
      {
        id: "HKQuantityTypeIdentifierStepCount",
        aggregation_level: "daily",
        data_points: [
          { ...point("2026-12-23", 5978), timestamp: "2026-12-23T23:00:00Z" },
          { ...point("2026-12-24", 311), timestamp: "2026-12-24T23:00:00Z" },
        ],
      },
    ],
  }

  it("reads each total on the phone's day", () => {
    expect(pointDay({ timestamp: "2026-12-24T23:00:00Z" })).toBe("2026-12-25")
    expect(pointDay({ timestamp: "2026-12-25T00:00:00Z" })).toBe("2026-12-25")
    expect(pointDay({ timestamp: "2026-06-24T23:00:00Z" })).toBe("2026-06-25")
  })

  it("has today's numbers on today", () => {
    expect(parseHealthExport(east)).toMatchObject({
      date: "2026-12-25",
      metrics: { steps: 311 },
    })
  })

  it("keeps finished days on their own dates", () => {
    expect(parseHealthDays(east)).toEqual([{ date: "2026-12-24", steps: 5978 }])
  })
})

describe("hasNumbers", () => {
  it("is true with any of the day's metrics", () => {
    expect(hasNumbers(parseHealthExport(delivery)!)).toBe(true)
  })

  it("is false for an export with nothing for its day, as when locked", () => {
    const locked = parseHealthExport({
      ...delivery,
      export_date: "2026-11-16T18:13:11Z",
      date_range: { ...delivery.date_range, end: "2026-11-16T23:59:59Z" },
    })
    expect(locked?.metrics).toEqual({})
    expect(hasNumbers(locked!)).toBe(false)
  })

  it("only counts the metrics, not sleep", () => {
    const today = parseHealthExport(delivery)!
    expect(hasNumbers({ ...today, metrics: {} })).toBe(false)
  })
})

describe("parseHealthDays", () => {
  it("keeps the finished days, rounded, with a few metrics each", () => {
    // Not the export's own day, which is still going, nor 13 November, with
    // only the night's breathing rate, which isn't kept
    expect(parseHealthDays(delivery)).toEqual([
      { date: "2026-11-14", steps: 8432, sleepMinutes: 440 },
    ])
  })

  it("has nothing for the app's test ping", () => {
    expect(
      parseHealthDays({ test: true, export_date: "x", metrics: [] })
    ).toEqual([])
  })
})

describe("londonDay", () => {
  // A summer export just after midnight is still the previous day in UTC
  it("uses London's date, not UTC's", () => {
    expect(londonDay("2026-07-01T23:30:00Z")).toBe("2026-07-02")
    expect(londonDay("2026-11-15T23:30:00Z")).toBe("2026-11-15")
  })
})

// The latest numbers as the server sends them, a number of days old
const latest = (date: string, daysAgo: number) => ({
  date,
  updatedAt: `${date}T12:00:00Z`,
  metrics: {},
  sleep: null,
  daysAgo,
})

describe("days", () => {
  it("counts across months and clock changes", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01")
    // The clocks go back in London on 25 October 2026
    expect(addDays("2026-10-24", 2)).toBe("2026-10-26")
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2)
    expect(daysBetween("2026-11-15", "2026-11-15")).toBe(0)
  })

  it("names the latest numbers' day", () => {
    expect(healthDayLabel(latest("2026-11-15", 0))).toBe("Today")
    expect(healthDayLabel(latest("2026-11-14", 1))).toBe("Yesterday")
    expect(healthDayLabel(latest("2026-11-12", 3))).toBe("Thu 12 Nov")
    expect(healthDayCommand(latest("2026-11-14", 1))).toBe(
      "health-export --yesterday"
    )
    expect(healthDayCommand(latest("2026-11-12", 3))).toBe(
      "health-export --date 2026-11-12"
    )
  })
})

describe("fillDays", () => {
  it("gives a day with nothing kept its date only", () => {
    const days = [
      { date: "2026-11-10", steps: 1 },
      { date: "2026-11-12", steps: 3 },
    ]
    expect(fillDays(days, "2026-11-14")).toEqual([
      { date: "2026-11-10", steps: 1 },
      { date: "2026-11-11" },
      { date: "2026-11-12", steps: 3 },
      { date: "2026-11-13" },
      { date: "2026-11-14" },
    ])
  })

  it("is empty with nothing kept", () => {
    expect(fillDays([], "2026-11-14")).toEqual([])
  })
})
