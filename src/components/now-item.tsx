import type { ReactElement, ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"

// Shared by the listening and watching cards, on the home page and /now

/** Polling pauses while the tab is hidden, and refetches when it's shown again. */
export const POLL_INTERVAL = 30_000

// A progress bar along the bottom of a cover, a little in from its edges, on
// a dark track that shows on light artwork too
export const insetProgress =
  "absolute inset-x-1.5 bottom-1.5 [&_[data-slot=progress-track]]:bg-black/50 [&_[data-slot=progress-track]]:backdrop-blur-sm"

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})
const when = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/London",
})

export function NowItem({
  link,
  media,
  title,
  details,
  live,
}: {
  /** Makes the card a link, like `<a href=… />`. */
  link?: ReactElement
  media: ReactNode
  title: string
  details: string
  /** Shown beside the card while it's playing, like the equalizer. */
  live?: ReactNode
}) {
  return (
    <Item
      data-reveal
      variant="outline"
      className="rounded-xl bg-card p-4"
      render={link}
    >
      {media}
      <ItemContent className="min-w-0 gap-1">
        <ItemTitle className="text-base">
          <span className="truncate">{title}</span>
          {link && (
            <ArrowUpRightIcon className="size-3.5 shrink-0 text-muted-foreground group-hover/item:text-primary motion-safe:transition-transform motion-safe:group-hover/item:translate-x-0.5 motion-safe:group-hover/item:-translate-y-0.5" />
          )}
        </ItemTitle>
        {details && (
          <ItemDescription className="truncate text-sm">
            {details}
          </ItemDescription>
        )}
      </ItemContent>
      {live && <ItemActions>{live}</ItemActions>}
    </Item>
  )
}

/** "Live" while it's playing, else when it last played. */
export function Status({ verb, date }: { verb: string; date: string | null }) {
  if (!date) {
    return (
      <Badge>
        <span className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" />
        Live
      </Badge>
    )
  }
  return (
    <Badge>
      <span className="sr-only">{verb} </span>
      <time dateTime={date}>
        {/* A date with no time, like a book's finish, is just the day */}
        {(/^\d{4}-\d{2}-\d{2}$/.test(date) ? day : when).format(new Date(date))}
      </time>
    </Badge>
  )
}

export function NowLoading({ media }: { media: string }) {
  return (
    <Item variant="outline" className="rounded-xl p-4" aria-busy="true">
      <Skeleton className={`${media} rounded-md`} />
      <ItemContent className="gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3.5 w-28" />
      </ItemContent>
    </Item>
  )
}

export function Nothing({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}
