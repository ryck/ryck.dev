import { createFileRoute } from "@tanstack/react-router"
import {
  ActivityIcon,
  AlarmClockIcon,
  AnchorIcon,
  ArmchairIcon,
  AudioWaveformIcon,
  BatteryIcon,
  BedIcon,
  BrainIcon,
  ClockIcon,
  CloudMoonIcon,
  CloudSunIcon,
  DropletIcon,
  DumbbellIcon,
  EyeIcon,
  FlameKindlingIcon,
  FootprintsIcon,
  GaugeIcon,
  HeartIcon,
  MoonStarIcon,
  MountainIcon,
  MoveHorizontalIcon,
  PersonStandingIcon,
  RouteIcon,
  ScaleIcon,
  SigmaIcon,
  SquareActivityIcon,
  StethoscopeIcon,
  ThermometerIcon,
  TimerIcon,
  WavesIcon,
  WindIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useMemo } from "react"
import type { Format } from "@number-flow/react"
import { ColumnChart } from "@/components/bar-charts"
import type { Row } from "@/components/bar-charts"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import { Stat } from "@/components/stat-cards"
import { TerminalSection, slug } from "@/components/terminal"
import { Unavailable } from "@/components/unavailable"
import { Updated, clock, dayAndClock } from "@/components/updated"
import { site } from "@/content/site"
import {
  getHealthHistory,
  getHealthStats,
  healthDayCommand,
  healthDayLabel,
} from "@/lib/health"
import type { HealthDay, HealthToday, LatestHealth } from "@/lib/health"
import { shareMeta } from "@/lib/og"

const description =
  "Today's numbers from Apple Health, sent by my iPhone about once an hour: activity, walking, heart, vitals and sleep, and a few of them over the last 30 days."

export const Route = createFileRoute("/stats/health")({
  loader: async () => {
    const [today, days] = await Promise.all([
      getHealthStats(),
      getHealthHistory(),
    ])
    return { today, days }
  },
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Health",
        description,
        meta: "ryck.dev/stats/health",
        path: "/stats/health",
      }),
      { title: `Health - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  // Short, like /stats: the numbers change about once an hour
  headers: () => ({
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300",
  }),
  component: Health,
})

const whole: Format = { maximumFractionDigits: 0 }
const oneDecimal: Format = { maximumFractionDigits: 1 }

type HealthStat = {
  label: string
  icon: LucideIcon
  value: number | null | undefined
  format?: Format
  unit?: string
  note?: string
}

/** Everything the phone sends, grouped; anything not measured that day is left out. */
function healthGroups({ metrics, sleep }: HealthToday) {
  const groups: Array<{
    title: string
    icon: LucideIcon
    stats: Array<HealthStat>
  }> = [
    {
      title: "Activity",
      icon: DumbbellIcon,
      stats: [
        { label: "Steps", icon: FootprintsIcon, value: metrics.steps },
        {
          label: "Distance",
          icon: RouteIcon,
          value: metrics.distanceKm,
          format: oneDecimal,
          unit: "km",
        },
        {
          label: "Active energy",
          icon: FlameKindlingIcon,
          value: metrics.activeEnergyKcal,
          unit: "kcal",
        },
        {
          label: "Resting energy",
          icon: BatteryIcon,
          value: metrics.basalEnergyKcal,
          unit: "kcal",
        },
        {
          label: "Total energy",
          icon: SigmaIcon,
          value: metrics.totalEnergyKcal,
          unit: "kcal",
        },
        {
          label: "Exercise",
          icon: TimerIcon,
          value: metrics.exerciseMinutes,
          unit: "min",
        },
        {
          label: "Flights climbed",
          icon: MountainIcon,
          value: metrics.flightsClimbed,
        },
        {
          label: "Daylight",
          icon: CloudSunIcon,
          value: metrics.daylightMinutes,
          unit: "min",
        },
      ],
    },
    {
      title: "Walking",
      icon: PersonStandingIcon,
      stats: [
        {
          label: "Walking speed",
          icon: GaugeIcon,
          value: metrics.walkingSpeedKmh,
          format: oneDecimal,
          unit: "km/h",
        },
        {
          label: "Step length",
          icon: MoveHorizontalIcon,
          value: metrics.stepLengthCm,
          unit: "cm",
        },
        {
          label: "Walking asymmetry",
          icon: ScaleIcon,
          value: metrics.walkingAsymmetryPercent,
          format: oneDecimal,
          unit: "%",
        },
      ],
    },
    {
      title: "Heart",
      icon: HeartIcon,
      stats: [
        {
          label: "Average heart rate",
          icon: SquareActivityIcon,
          value: metrics.heartRate,
          unit: "bpm",
        },
        {
          label: "Resting heart rate",
          icon: ArmchairIcon,
          value: metrics.restingHeartRate,
          unit: "bpm",
        },
        {
          label: "Walking heart rate",
          icon: ActivityIcon,
          value: metrics.walkingHeartRate,
          unit: "bpm",
        },
        {
          label: "Heart rate variability",
          icon: AudioWaveformIcon,
          value: metrics.heartRateVariability,
          unit: "ms",
        },
      ],
    },
    {
      title: "Vitals",
      icon: StethoscopeIcon,
      stats: [
        {
          label: "Blood oxygen",
          icon: DropletIcon,
          value: metrics.bloodOxygenPercent,
          unit: "%",
        },
      ],
    },
    {
      title: "Sleep",
      icon: BedIcon,
      stats: sleep
        ? [
            {
              label: "Asleep",
              icon: AlarmClockIcon,
              value: sleep.minutes / 60,
              format: oneDecimal,
              unit: "h",
              note: `${clock.format(new Date(sleep.start))} → ${clock.format(new Date(sleep.end))}`,
            },
            {
              label: "Deep",
              icon: AnchorIcon,
              value: sleep.deepMinutes,
              unit: "min",
            },
            {
              label: "REM",
              icon: BrainIcon,
              value: sleep.remMinutes,
              unit: "min",
            },
            {
              label: "Core",
              icon: CloudMoonIcon,
              value: sleep.coreMinutes,
              unit: "min",
            },
            {
              label: "Awake",
              icon: EyeIcon,
              value: sleep.awakeMinutes,
              unit: "min",
            },
            {
              label: "Sleeping heart rate",
              icon: MoonStarIcon,
              value: sleep.heartRate,
              unit: "bpm",
            },
            {
              label: "Respiratory rate",
              icon: WindIcon,
              value: sleep.metrics.respiratoryRate,
              format: oneDecimal,
              unit: "breaths/min",
            },
            {
              label: "Wrist temperature",
              icon: ThermometerIcon,
              value: sleep.metrics.wristTemperature,
              format: oneDecimal,
              unit: "°C",
            },
            {
              label: "Breathing disturbances",
              icon: WavesIcon,
              value: sleep.metrics.breathingDisturbances,
              format: oneDecimal,
            },
          ]
        : [],
    },
  ]
  return groups
    .map((group) => ({
      ...group,
      stats: group.stats.filter(
        (stat): stat is HealthStat & { value: number } => stat.value != null
      ),
    }))
    .filter((group) => group.stats.length > 0)
}

/**
 * The latest numbers: today's, or, before any arrive today, the last ones
 * sent, under the day they're for.
 */
function Latest({ health }: { health: LatestHealth }) {
  return (
    <TerminalSection
      label={healthDayLabel(health)}
      command={healthDayCommand(health)}
      className="pt-8"
      action={
        <Updated
          at={health.updatedAt}
          icon={ClockIcon}
          format={health.daysAgo === 0 ? clock : dayAndClock}
        />
      }
    >
      <div className="flex flex-col gap-6">
        {healthGroups(health).map((group) => (
          <section
            key={group.title}
            id={`health-${slug(group.title)}`}
            className="flex flex-col gap-3"
          >
            <h3 className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <group.icon aria-hidden="true" className="size-4" />
              {group.title}
            </h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {group.stats.map((stat, index) => (
                <Stat key={stat.label} index={index} format={whole} {...stat} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </TerminalSection>
  )
}

// "Sat 14 Nov" in tooltips; the day of the month under the columns
const dayLabel = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})
const grouped = new Intl.NumberFormat("en-GB")
const hours = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 })

// The day under each column, every day in the history, including any the
// phone sent nothing for
const columnLabels = (days: Array<HealthDay>) =>
  days.map((day) => dayLabel.format(new Date(`${day.date}T12:00:00Z`)))

/** A bar for each day with that number; days without it are left as gaps. */
function toRows(
  days: Array<HealthDay>,
  pick: (day: HealthDay) => number | undefined
) {
  return days.flatMap((day) => {
    const value = pick(day)
    return value == null
      ? []
      : [{ label: dayLabel.format(new Date(`${day.date}T12:00:00Z`)), value }]
  })
}

const average = (rows: Array<Row>) =>
  rows.length
    ? rows.reduce((sum, { value }) => sum + value, 0) / rows.length
    : null

// Every seventh day counting back from the latest, so the ticks fit on a
// phone and stay on the same weekday, gaps or not
function weekly(labels: Array<string>) {
  const shown = new Set(
    labels.filter((_, index) => (labels.length - 1 - index) % 7 === 0)
  )
  return (label: string) => (shown.has(label) ? label.split(" ")[1] : "")
}

function LastDays({ days }: { days: Array<HealthDay> }) {
  const labels = useMemo(() => columnLabels(days), [days])
  const tick = useMemo(() => weekly(labels), [labels])
  const charts = useMemo(() => {
    const all = [
      {
        title: "Steps",
        icon: FootprintsIcon,
        unit: "step",
        rows: toRows(days, (day) => day.steps),
      },
      {
        title: "Exercise",
        icon: TimerIcon,
        unit: "minute",
        format: (value: number) => `${value} min`,
        rows: toRows(days, (day) => day.exerciseMinutes),
      },
      {
        title: "Active energy",
        icon: FlameKindlingIcon,
        unit: "kcal",
        format: (value: number) => `${grouped.format(value)} kcal`,
        rows: toRows(days, (day) => day.activeEnergyKcal),
      },
      {
        title: "Asleep",
        icon: AlarmClockIcon,
        unit: "hour",
        format: (value: number) => `${hours.format(value)} h`,
        rows: toRows(days, (day) =>
          day.sleepMinutes == null ? undefined : day.sleepMinutes / 60
        ),
      },
      {
        title: "Resting heart rate",
        icon: ArmchairIcon,
        unit: "bpm",
        format: (value: number) => `${value} bpm`,
        rows: toRows(days, (day) => day.restingHeartRate),
      },
      {
        title: "Heart rate variability",
        icon: AudioWaveformIcon,
        unit: "ms",
        format: (value: number) => `${value} ms`,
        rows: toRows(days, (day) => day.heartRateVariability),
      },
    ]
    return all.filter(({ rows }) => rows.length > 0)
  }, [days])

  const averages = [
    { label: "Steps a day", icon: FootprintsIcon, title: "Steps" },
    {
      label: "Exercise a day",
      icon: TimerIcon,
      title: "Exercise",
      unit: "min",
    },
    {
      label: "Sleep a night",
      icon: BedIcon,
      title: "Asleep",
      unit: "h",
      format: { maximumFractionDigits: 1 },
    },
    {
      label: "Resting heart rate",
      icon: HeartIcon,
      title: "Resting heart rate",
      unit: "bpm",
    },
  ].flatMap(({ title, ...stat }) => {
    const value = average(
      charts.find((chart) => chart.title === title)?.rows ?? []
    )
    return value == null ? [] : [{ ...stat, value }]
  })

  return (
    <TerminalSection
      label="Last 30 days"
      command="health-export --days 30"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {averages.map((stat, index) => (
            <Stat
              key={stat.label}
              index={index}
              format={whole}
              note="Average"
              {...stat}
            />
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {charts.map((chart, index) => (
            <ColumnChart
              key={chart.title}
              index={index}
              rows={chart.rows}
              labels={labels}
              title={chart.title}
              icon={chart.icon}
              unit={chart.unit}
              format={chart.format}
              tick={tick}
              height={180}
              ariaLabel={`${chart.title} each day, for the last 30 days`}
            />
          ))}
        </div>
      </div>
    </TerminalSection>
  )
}

function Health() {
  const { today, days } = Route.useLoaderData()
  const sections = useMemo(
    () =>
      [today && healthDayLabel(today), days.length > 0 && "Last 30 days"]
        .filter((title): title is string => Boolean(title))
        .map((title) => ({ id: slug(title), title })),
    [today, days]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Health</h1>
        <p className="text-base text-muted-foreground">
          From Apple Health: my iPhone sends today's numbers about once an hour.
          The site keeps a few of them from each day, for the last 30 days.
        </p>
      </section>

      {sections.length > 0 ? (
        <>
          <PageContentsBar {...contents} />
          <PageContentsBody {...contents}>
            {today && <Latest health={today} />}
            {days.length > 0 && <LastDays days={days} />}
          </PageContentsBody>
        </>
      ) : (
        <Unavailable source="Apple Health" className="py-16" />
      )}
    </main>
  )
}
