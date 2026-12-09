import { cn } from "cn"
import type { Format } from "@number-flow/react"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { AnimatedNumber } from "@/components/animated-number"
import { revealStyle } from "@/components/terminal"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Meter, MeterLabel, MeterValue } from "@/components/ui/meter"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// The cards the Stats and PlayStation pages are built from

// Fixed zone so the server and the browser print the same time
const playedAt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})

export function Stat({
  label,
  icon: Icon,
  value,
  format,
  prefix,
  unit,
  note,
  action,
  index,
  children,
  className,
}: {
  label: string
  icon: LucideIcon
  /** Numbers count up as the card comes into view */
  value: ReactNode
  format?: Format
  prefix?: string
  unit?: string
  note?: ReactNode
  action?: ReactNode
  index: number
  /** Shown beside the value, filling the rest of the line */
  children?: ReactNode
  className?: string
}) {
  return (
    <Card data-reveal style={revealStyle(index)} className={className}>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon aria-hidden="true" className="size-3.5" />
          {label}
        </CardDescription>
        <CardTitle
          className={cn(
            "text-3xl font-semibold tracking-tight tabular-nums",
            children && "flex items-center gap-4"
          )}
        >
          {/* nowrap keeps the unit beside its number when a badge takes the room */}
          <span className="shrink-0 whitespace-nowrap">
            {typeof value === "number" ? (
              <AnimatedNumber value={value} format={format} prefix={prefix} />
            ) : (
              value
            )}
            {unit && (
              <span className="ms-1 text-sm font-normal text-muted-foreground">
                {unit}
              </span>
            )}
          </span>
          {children && <div className="min-w-0 flex-1">{children}</div>}
        </CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      {note && (
        <CardContent className="text-muted-foreground">{note}</CardContent>
      )}
    </Card>
  )
}

function RankBadge({
  rank,
  playedAt: at,
  verb = "Played",
}: {
  rank: number
  playedAt?: string
  verb?: string
}) {
  // Lines up with the title, like ItemMedia, when the row has a second line
  const className =
    "tabular-nums group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start"
  if (!at) {
    return <Badge className={className}>{rank}</Badge>
  }
  const time = playedAt.format(new Date(at))
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={<Badge className={cn(className, "cursor-help")} />}
        >
          {rank}
        </TooltipTrigger>
        <TooltipContent>
          <time dateTime={at}>{time}</time>
        </TooltipContent>
      </Tooltip>
      {/* The tooltip only shows on hover, so the time is read out here too */}
      <span className="sr-only">
        {verb} {time}
      </span>
    </>
  )
}

export function TopList({
  title,
  icon: Icon,
  items,
  verb,
}: {
  title: string
  icon: LucideIcon
  /** What happened at each row's time, read out after it: "Played" by default */
  verb?: string
  items: Array<{
    key: string
    title: string
    description?: string
    url: string
    image: string | null
    /** When it was played, shown in a tooltip on the row's number */
    playedAt?: string
  }>
}) {
  return (
    <Card data-reveal>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon aria-hidden="true" className="size-3.5" />
          {title}
        </CardDescription>
      </CardHeader>
      {/* Inset so each row's hover background sits inside the card's padding */}
      <CardContent className="px-1.5">
        <ItemGroup className="gap-0">
          {items.map((item, index) => (
            <li key={item.key}>
              <Item
                size="xs"
                render={
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <RankBadge
                  rank={index + 1}
                  playedAt={item.playedAt}
                  verb={verb}
                />
                <ItemMedia variant="image" className="size-8">
                  {/* Far down the page, so fetched only as it nears the screen */}
                  {item.image && <img src={item.image} alt="" loading="lazy" />}
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full">
                    {/* On a span, as the title is a flex box and won't show the ellipsis */}
                    <span className="truncate">{item.title}</span>
                  </ItemTitle>
                  {item.description && (
                    <ItemDescription className="truncate">
                      {item.description}
                    </ItemDescription>
                  )}
                </ItemContent>
              </Item>
            </li>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}

/** A top 10, each bar against the first. */
export function MeterList({
  title,
  icon: Icon,
  unit,
  items,
}: {
  title: string
  icon: LucideIcon
  unit: string
  items: Array<{ label: string; count: number }>
}) {
  return (
    <Card data-reveal>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon aria-hidden="true" className="size-3.5" />
          {title}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {items.map(({ label, count }) => (
          <Meter
            key={label}
            value={count}
            max={items[0].count}
            getAriaValueText={() => `${count} ${unit}`}
          >
            <MeterLabel className="truncate">{label}</MeterLabel>
            <MeterValue>{() => count}</MeterValue>
          </Meter>
        ))}
      </CardContent>
    </Card>
  )
}
