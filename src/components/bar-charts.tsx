import { barX, barY, defineChart } from "@tanstack/charts"
import { scaleBand } from "@tanstack/charts/scales/band"
import { scaleLinear } from "@tanstack/charts/scales/linear"
import { tooltip } from "@tanstack/charts/tooltip"
import type { LucideIcon } from "lucide-react"
import { useMemo } from "react"
import {
  AnimatedChart,
  ChartCard,
  INITIAL_WIDTH,
} from "@/components/chart-card"

// Plain bar charts over labelled numbers, for the Spotify and Flights pages

const grouped = new Intl.NumberFormat("en-GB")

export type Row = { label: string; value: number }

type ChartProps = {
  rows: Array<Row>
  /** Every column, in order, when some have no bar, like a day with no numbers */
  labels?: Array<string>
  title: string
  icon: LucideIcon
  index: number
  /** What a bar counts, like "song", for tooltips and screen readers */
  unit: string
  /** The value in words, where adding an s to the unit won't do, like km */
  format?: (value: number) => string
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
export function ColumnChart({
  rows,
  labels,
  title,
  icon,
  index,
  unit,
  format,
  ariaLabel,
  tick = (label) => label,
  axisLabel,
  height = 220,
  className,
}: ChartProps) {
  const describe = useMemo(
    () => format ?? ((value: number) => count(value, unit)),
    [format, unit]
  )
  const definition = useMemo(
    () =>
      defineChart({
        marks: [barY(rows, { x: "label", y: "value", inset: 2, radius: 3 })],
        scales: {
          x: {
            // An instance keeps its domain, so every label gets a column; a
            // factory has its domain inferred from the bars, and would drop
            // the empty ones
            scale: labels
              ? scaleBand<string>().domain(labels).padding(0.1)
              : () =>
                  scaleBand<string>()
                    .domain(rows.map(({ label }) => label))
                    .padding(0.1),
            axis: { label: axisLabel, ticks: { size: 0, format: tick } },
          },
          y: {
            scale: scaleLinear,
            nice: true,
            grid: true,
            axis: { ticks: { format: (value) => grouped.format(value) } },
          },
        },
        tooltip: {
          use: tooltip,
          format: ({ datum }) => `${datum.label}: ${describe(datum.value)}`,
        },
      }),
    [rows, labels, describe, tick, axisLabel]
  )
  const values = new Map(rows.map(({ label, value }) => [label, value]))
  return (
    <ChartCard index={index} title={title} icon={icon} className={className}>
      <AnimatedChart
        definition={definition}
        height={height}
        initialWidth={INITIAL_WIDTH}
        ariaLabel={ariaLabel}
        ariaDescription={(labels ?? [...values.keys()])
          .map((label) => {
            const value = values.get(label)
            return `${label}: ${value == null ? "nothing" : describe(value)}`
          })
          .join(", ")}
      />
    </ChartCard>
  )
}

/** Horizontal bars, longest first, for names too long to fit under a column. */
export function RowChart({
  rows,
  title,
  icon,
  index,
  unit,
  format,
  ariaLabel,
  className,
}: ChartProps) {
  const describe = useMemo(
    () => format ?? ((value: number) => count(value, unit)),
    [format, unit]
  )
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
          format: ({ datum }) => `${datum.label}: ${describe(datum.value)}`,
        },
      }),
    [rows, describe]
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
          .map(({ label, value }) => `${label}: ${describe(value)}`)
          .join(", ")}
      />
    </ChartCard>
  )
}
