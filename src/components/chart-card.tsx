import { motion } from "@tanstack/charts/motion"
import type { ChartValue } from "@tanstack/charts"
import { Chart } from "@tanstack/react-charts"
import type { ChartProps } from "@tanstack/react-charts"
import { Chart as MotionChart } from "@tanstack/react-charts/core"
import type { LucideIcon } from "lucide-react"
import { useMemo } from "react"
import type { ReactNode } from "react"
import { revealStyle } from "@/components/terminal"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { useInView } from "@/hooks/use-in-view"
import { useReducedMotion } from "@/hooks/use-reduced-motion"

// The pieces the PlayStation and Spotify pages' charts are built from

// Wide enough for a first render on the server; the chart then follows its card
export const INITIAL_WIDTH = 480

/**
 * A chart that grows into place as it scrolls into view, as its card fades
 * in: bars from their baseline, dots one after another. Until then, and
 * with less motion turned on, it's the still chart the server sent.
 */
export function AnimatedChart<
  TDatum,
  TXValue extends ChartValue = ChartValue,
  TYValue extends ChartValue = ChartValue,
>(
  // Without the render hooks, whose context differs between the two charts
  props: Omit<ChartProps<TDatum, TXValue, TYValue>, "onRender" | "renderSvg">
) {
  const [ref, inView] = useInView<HTMLDivElement>()
  const reduced = useReducedMotion()
  // Replays the entrance over the server's SVG, which it skips by default
  const renderer = useMemo(
    () => motion<TDatum, TXValue, TYValue>({ initial: "always" }),
    []
  )
  return (
    <div ref={ref}>
      {inView && !reduced ? (
        <MotionChart renderer={renderer} {...props} />
      ) : (
        <Chart {...props} />
      )}
    </div>
  )
}

/** A card holding one chart, titled like the page's other cards. */
export function ChartCard({
  title,
  icon: Icon,
  index,
  className,
  children,
}: {
  title: string
  icon: LucideIcon
  index: number
  className?: string
  children: ReactNode
}) {
  return (
    <Card data-reveal style={revealStyle(index)} className={className}>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon aria-hidden="true" className="size-3.5" />
          {title}
        </CardDescription>
      </CardHeader>
      {/*
        The chart's text and grid follow the muted text colour and its bars
        the site's amber, so both change with the theme. min-w-0 lets it
        shrink with the grid instead of overflowing it
      */}
      <CardContent className="min-w-0 font-mono text-xs text-muted-foreground [--ts-chart-1:var(--primary)]">
        {children}
      </CardContent>
    </Card>
  )
}
