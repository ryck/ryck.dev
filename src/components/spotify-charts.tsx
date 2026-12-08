import { barX, barY, defineChart } from "@tanstack/charts"
import { scaleBand } from "@tanstack/charts/scales/band"
import { scaleLinear } from "@tanstack/charts/scales/linear"
import { tooltip } from "@tanstack/charts/tooltip"
import {
  CalendarRangeIcon,
  ClockIcon,
  MicVocalIcon,
  RulerIcon,
  SunMoonIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useMemo } from "react"
import {
  AnimatedChart,
  ChartCard,
  INITIAL_WIDTH,
} from "@/components/chart-card"
import type { SpotifyWrapped } from "@/lib/spotify"

const grouped = new Intl.NumberFormat("en-GB")

type Row = { label: string; value: number }

type ChartProps = {
  rows: Array<Row>
  title: string
  icon: LucideIcon
  index: number
  /** What a bar counts, like "song", for tooltips and screen readers */
  unit: string
  ariaLabel: string
  /** Shorter tick labels, so many columns fit on a phone */
  tick?: (label: string) => string
  /** A heading for the axis under the columns */
  axisLabel?: string
  height?: number
  className?: string
}

const count = (value: number, unit: string) =>
  `${grouped.format(value)} ${unit}${value === 1 ? "" : "s"}`

/** Vertical bars, in the order given: years, lengths, hours. */
function ColumnChart({
  rows,
  title,
  icon,
  index,
  unit,
  ariaLabel,
  tick = (label) => label,
  axisLabel,
  height = 220,
  className,
}: ChartProps) {
  const definition = useMemo(
    () =>
      defineChart({
        marks: [barY(rows, { x: "label", y: "value", inset: 2, radius: 3 })],
        scales: {
          x: {
            scale: () =>
              scaleBand<string>()
                .domain(rows.map(({ label }) => label))
                .padding(0.1),
            axis: { label: axisLabel, ticks: { size: 0, format: tick } },
          },
          y: { scale: scaleLinear, nice: true, grid: true },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) => `${datum.label}: ${count(datum.value, unit)}`,
        },
      }),
    [rows, unit, tick, axisLabel]
  )
  return (
    <ChartCard index={index} title={title} icon={icon} className={className}>
      <AnimatedChart
        definition={definition}
        height={height}
        initialWidth={INITIAL_WIDTH}
        ariaLabel={ariaLabel}
        ariaDescription={rows
          .map(({ label, value }) => `${label}: ${count(value, unit)}`)
          .join(", ")}
      />
    </ChartCard>
  )
}

/** Horizontal bars, longest first, for names too long to fit under a column. */
function RowChart({
  rows,
  title,
  icon,
  index,
  unit,
  ariaLabel,
  className,
}: ChartProps) {
  const definition = useMemo(
    () =>
      defineChart({
        marks: [barX(rows, { x: "value", y: "label", inset: 2, radius: 3 })],
        scales: {
          x: {
            scale: scaleLinear,
            nice: true,
            grid: true,
            axis: { ticks: { format: (value) => grouped.format(value) } },
          },
          y: {
            scale: () =>
              scaleBand<string>()
                .domain(rows.map(({ label }) => label))
                .padding(0.15),
            axis: { ticks: { size: 0 } },
          },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) => `${datum.label}: ${count(datum.value, unit)}`,
        },
      }),
    [rows, unit]
  )
  return (
    <ChartCard index={index} title={title} icon={icon} className={className}>
      <AnimatedChart
        definition={definition}
        // Room for every bar, so none is squeezed thinner than its label
        height={Math.max(120, rows.length * 28 + 40)}
        initialWidth={INITIAL_WIDTH}
        ariaLabel={ariaLabel}
        ariaDescription={rows
          .map(({ label, value }) => `${label}: ${count(value, unit)}`)
          .join(", ")}
      />
    </ChartCard>
  )
}

// '90s rather than 1990s, so a century of decades fits on a phone
const shortDecade = (decade: string) => `’${decade.slice(2)}`

export function DecadesChart({
  decades,
  index,
}: {
  decades: SpotifyWrapped["decades"]
  index: number
}) {
  const rows = useMemo(
    () => decades.map(({ decade, songs }) => ({ label: decade, value: songs })),
    [decades]
  )
  return (
    <ColumnChart
      rows={rows}
      title="Songs by decade"
      icon={CalendarRangeIcon}
      index={index}
      unit="song"
      tick={shortDecade}
      ariaLabel="Songs by the decade they came out"
    />
  )
}

const minutesTick = (minutes: string) => `${minutes}m`

export function LengthsChart({
  lengths,
  index,
}: {
  lengths: SpotifyWrapped["lengths"]
  index: number
}) {
  const rows = useMemo(
    () =>
      lengths.map(({ minutes, songs }) => ({
        label: minutes,
        value: songs,
      })),
    [lengths]
  )
  return (
    <ColumnChart
      rows={rows}
      title="Songs by length"
      icon={RulerIcon}
      index={index}
      unit="song"
      tick={minutesTick}
      axisLabel="Minutes long"
      ariaLabel="Songs by how many minutes long they are"
    />
  )
}

export function ArtistSongsChart({
  artists,
  index,
}: {
  artists: SpotifyWrapped["artistSongs"]
  index: number
}) {
  const rows = useMemo(
    () => artists.map(({ name, songs }) => ({ label: name, value: songs })),
    [artists]
  )
  return (
    <RowChart
      rows={rows}
      title="Most songs"
      icon={MicVocalIcon}
      index={index}
      unit="song"
      ariaLabel="The artists with the most songs in the top 500"
    />
  )
}

export function PeriodsChart({
  periods,
  index,
}: {
  periods: SpotifyWrapped["periods"]
  index: number
}) {
  const rows = useMemo(
    () => periods.map(({ name, songs }) => ({ label: name, value: songs })),
    [periods]
  )
  return (
    <RowChart
      rows={rows}
      title="Different songs"
      icon={ClockIcon}
      index={index}
      unit="song"
      ariaLabel="Different songs played in the last 4 weeks, 6 months and 12 months"
    />
  )
}

// Every third hour, so a day's labels fit on a phone
const hourTick = (hour: string) => (Number(hour) % 3 === 0 ? hour : "")

export function HoursOfDayChart({
  hours,
  index,
  className,
}: {
  hours: SpotifyWrapped["hoursOfDay"]
  index: number
  className?: string
}) {
  const rows = useMemo(
    () => hours.map(({ hour, plays }) => ({ label: hour, value: plays })),
    [hours]
  )
  return (
    <ColumnChart
      rows={rows}
      title="Time of day"
      icon={SunMoonIcon}
      index={index}
      unit="play"
      tick={hourTick}
      axisLabel="Hour, London time"
      ariaLabel="The last 50 plays by the hour they started"
      className={className}
    />
  )
}
