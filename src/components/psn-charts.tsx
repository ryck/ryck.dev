import { barX, barY, defineChart, dot, text } from "@tanstack/charts"
import { decorative } from "@tanstack/charts/mark/decorative"
import { scaleBand } from "@tanstack/charts/scales/band"
import { scaleLinear } from "@tanstack/charts/scales/linear"
import { tooltip } from "@tanstack/charts/tooltip"
import { scaleLog } from "d3-scale"
import {
  CalendarIcon,
  ChartScatterIcon,
  MonitorIcon,
  PercentIcon,
  TagIcon,
  TrophyIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useMemo } from "react"
import {
  AnimatedChart,
  ChartCard,
  INITIAL_WIDTH,
} from "@/components/chart-card"
import type { PsnStats } from "@/lib/psn"

const grouped = new Intl.NumberFormat("en-GB")

const plural = (count: number, word: string) =>
  `${grouped.format(count)} ${word}${count === 1 ? "" : "s"}`

/** New games each year, by when each was first played. */
export function YearsChart({
  years,
  index,
}: {
  years: PsnStats["years"]
  index: number
}) {
  const definition = useMemo(
    () =>
      defineChart({
        marks: [barY(years, { x: "year", y: "games", inset: 2, radius: 3 })],
        scales: {
          x: {
            scale: () =>
              scaleBand<string>()
                .domain(years.map(({ year }) => year))
                .padding(0.1),
            // '16 rather than 2016, so a dozen years fit on a phone
            axis: { ticks: { size: 0, format: (year) => `’${year.slice(2)}` } },
          },
          y: { scale: scaleLinear, nice: true, grid: true },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) =>
            `${datum.year}: ${plural(datum.games, "game")}`,
        },
      }),
    [years]
  )
  return (
    <ChartCard index={index} title="New games each year" icon={CalendarIcon}>
      <AnimatedChart
        definition={definition}
        height={220}
        initialWidth={INITIAL_WIDTH}
        ariaLabel="Games first played each year"
        ariaDescription={years
          .map(({ year, games }) => `${year}: ${plural(games, "game")}`)
          .join(", ")}
      />
    </ChartCard>
  )
}

type HoursRow = { name: string; hours: number; games: number }

/** Hours by console or genre, longest bar first. */
function HoursChart({
  rows,
  title,
  of,
  icon,
  index,
}: {
  rows: Array<HoursRow>
  title: string
  /** What the bars are, for screen readers */
  of: string
  icon: LucideIcon
  index: number
}) {
  const definition = useMemo(
    () =>
      defineChart({
        marks: [barX(rows, { x: "hours", y: "name", inset: 2, radius: 3 })],
        scales: {
          x: {
            scale: scaleLinear,
            nice: true,
            grid: true,
            axis: {
              ticks: { format: (hours) => `${grouped.format(hours)}h` },
            },
          },
          y: {
            scale: () =>
              scaleBand<string>()
                .domain(rows.map(({ name }) => name))
                .padding(0.15),
            axis: { ticks: { size: 0 } },
          },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) =>
            `${datum.name}: ${grouped.format(datum.hours)}h, ${plural(datum.games, "game")}`,
        },
      }),
    [rows]
  )
  return (
    <ChartCard index={index} title={title} icon={icon}>
      <AnimatedChart
        definition={definition}
        // Room for every bar, so none is squeezed thinner than its label
        height={Math.max(120, rows.length * 28 + 40)}
        initialWidth={INITIAL_WIDTH}
        ariaLabel={`Hours played by ${of}`}
        ariaDescription={rows
          .map(({ name, hours }) => `${name}: ${grouped.format(hours)} hours`)
          .join(", ")}
      />
    </ChartCard>
  )
}

export function ConsolesChart({
  consoles,
  index,
}: {
  consoles: PsnStats["consoles"]
  index: number
}) {
  return (
    <HoursChart
      rows={consoles}
      title="Hours by console"
      of="console"
      icon={MonitorIcon}
      index={index}
    />
  )
}

export function GenresChart({
  genres,
  index,
}: {
  genres: PsnStats["genres"]
  index: number
}) {
  return (
    <HoursChart
      rows={genres}
      title="Hours by genre"
      of="genre, counting each game in every genre it's in"
      icon={TagIcon}
      index={index}
    />
  )
}

// Close to the colours of the trophies themselves
const trophyTypes = [
  { type: "platinum", name: "Platinum", colour: "#8fa9c9" },
  { type: "gold", name: "Gold", colour: "#d4a72c" },
  { type: "silver", name: "Silver", colour: "#a3a8b0" },
  { type: "bronze", name: "Bronze", colour: "#b87333" },
] as const

/** Trophies earned of each kind, platinum first. */
export function TrophyTypesChart({
  trophies,
  index,
}: {
  trophies: PsnStats["trophies"]
  index: number
}) {
  const rows = useMemo(
    () => trophyTypes.map((row) => ({ ...row, count: trophies[row.type] })),
    [trophies]
  )
  const definition = useMemo(
    () =>
      defineChart({
        marks: [
          barX(rows, {
            x: "count",
            y: "name",
            fill: (row) => row.colour,
            inset: 2,
            radius: 3,
          }),
          // The count at the end of each bar, as two platinums don't make
          // a bar you can see beside 1,600 bronze
          decorative(
            text(rows, {
              x: "count",
              y: "name",
              text: (row) => grouped.format(row.count),
              anchor: "start",
              dx: 6,
              fill: "currentColor",
            })
          ),
        ],
        scales: {
          x: {
            scale: scaleLinear,
            nice: true,
            grid: true,
            axis: { ticks: { format: (count) => grouped.format(count) } },
          },
          y: {
            scale: () =>
              scaleBand<string>()
                .domain(rows.map(({ name }) => name))
                .padding(0.15),
            axis: { ticks: { size: 0 } },
          },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) =>
            `${datum.name}: ${grouped.format(datum.count)}`,
        },
      }),
    [rows]
  )
  return (
    <ChartCard index={index} title="Trophies by type" icon={TrophyIcon}>
      <AnimatedChart
        definition={definition}
        height={160}
        initialWidth={INITIAL_WIDTH}
        ariaLabel="Trophies earned by type"
        ariaDescription={rows
          .map(({ name, count }) => `${name}: ${grouped.format(count)}`)
          .join(", ")}
      />
    </ChartCard>
  )
}

/** How many games have each share of their trophies, in tens. */
export function ProgressChart({
  progress,
  index,
}: {
  progress: PsnStats["progress"]
  index: number
}) {
  const definition = useMemo(
    () =>
      defineChart({
        marks: [
          barY(progress, { x: "range", y: "games", inset: 2, radius: 3 }),
        ],
        scales: {
          x: {
            scale: () =>
              scaleBand<string>()
                .domain(progress.map(({ range }) => range))
                .padding(0.1),
            axis: {
              label: "% of the trophies",
              // Where each range starts, so eleven fit on a phone
              ticks: { size: 0, format: (range) => range.split("–")[0] ?? "" },
            },
          },
          y: { scale: scaleLinear, nice: true, grid: true },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) =>
            `${datum.range}% of the trophies: ${plural(datum.games, "game")}`,
        },
      }),
    [progress]
  )
  return (
    <ChartCard
      index={index}
      title="Trophies earned per game"
      icon={PercentIcon}
    >
      <AnimatedChart
        definition={definition}
        height={220}
        initialWidth={INITIAL_WIDTH}
        ariaLabel="Games by the share of their trophies earned"
        ariaDescription={progress
          .map(({ range, games }) => `${range}%: ${plural(games, "game")}`)
          .join(", ")}
      />
    </ChartCard>
  )
}

/** Each game's hours against the share of its trophies earned. */
export function HoursAndTrophiesChart({
  games,
  index,
  className,
}: {
  games: PsnStats["hoursAndTrophies"]
  index: number
  className?: string
}) {
  const definition = useMemo(
    () =>
      defineChart({
        marks: [
          dot(games, {
            x: "hours",
            y: "progress",
            key: "title",
            r: 4,
            fillOpacity: 0.7,
          }),
        ],
        scales: {
          x: {
            // From an hour to a thousand, which a straight scale would squash
            // into one corner
            scale: scaleLog().domain([1, 2000]).clamp(true),
            grid: true,
            axis: {
              label: "Hours played",
              ticks: {
                values: [1, 10, 100, 1000],
                format: (hours) => `${grouped.format(hours)}h`,
              },
            },
          },
          y: {
            scale: scaleLinear().domain([0, 100]),
            grid: true,
            axis: {
              label: "Trophies",
              ticks: { format: (progress) => `${progress}%` },
            },
          },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) =>
            `${datum.title}: ${grouped.format(datum.hours)}h, ${datum.progress}% of the trophies`,
        },
      }),
    [games]
  )
  return (
    <ChartCard
      index={index}
      title="Hours and trophies"
      icon={ChartScatterIcon}
      className={className}
    >
      <AnimatedChart
        definition={definition}
        height={300}
        initialWidth={INITIAL_WIDTH}
        ariaLabel="Hours played against the share of trophies earned, for each game"
        ariaDescription={`${plural(games.length, "game")}, from ${grouped.format(Math.min(...games.map(({ hours }) => hours)))} to ${grouped.format(Math.max(...games.map(({ hours }) => hours)))} hours`}
      />
    </ChartCard>
  )
}
