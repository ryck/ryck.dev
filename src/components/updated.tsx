import type { LucideIcon } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// Times of day in London, like "07:15"
export const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})

// A day and time in London, like "19 Dec, 23:40", for older updates
export const dayAndClock = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})

const updatedFull = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/London",
})

/** When a section's data last changed: short beside the prompt, in full on hover. */
export function Updated({
  at,
  icon: Icon,
  format,
}: {
  at: string
  icon: LucideIcon
  format: Intl.DateTimeFormat
}) {
  const date = new Date(at)
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time
            dateTime={at}
            className="flex cursor-help items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums"
          />
        }
      >
        <Icon aria-hidden="true" className="size-3.5" />
        <span className="sr-only">Updated</span>
        {format.format(date)}
      </TooltipTrigger>
      <TooltipContent>Updated {updatedFull.format(date)}</TooltipContent>
    </Tooltip>
  )
}
