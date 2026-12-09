import type { ReactElement, ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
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

export function NowItem({
  link,
  media,
  title,
  details,
  extra,
  actions,
}: {
  /** Makes the card a link, like `<a href=… />`. */
  link?: ReactElement
  media: ReactNode
  title: string
  details: string
  /** More lines, for the cards whose image is taller; empty ones are left out. */
  extra?: Array<string | null>
  /** At the end of the card, like Spotify's music note. */
  actions?: ReactNode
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
        <ItemTitle className="max-w-full text-base">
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
        {extra?.filter(Boolean).map((line) => (
          <ItemDescription key={line} className="truncate text-sm">
            {line}
          </ItemDescription>
        ))}
      </ItemContent>
      {actions && (
        // Top right; anything with mt-auto goes to the bottom right
        <ItemActions className="flex-col items-end self-stretch">
          {actions}
        </ItemActions>
      )}
    </Item>
  )
}

/** In place of a missing cover: the card's icon, on a plain tile. */
export function NoArt({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="flex size-full items-center justify-center bg-muted text-muted-foreground [&_svg]:size-6"
    >
      {children}
    </div>
  )
}

export function NowLoading({
  media,
  icon,
  lines = 2,
}: {
  media: string
  /** The card's icon, as on a card with no art. */
  icon: ReactNode
  /** Lines of text, title included, as many as the card has. */
  lines?: 2 | 3
}) {
  return (
    <Item variant="outline" className="rounded-xl p-4" aria-busy="true">
      <Skeleton
        className={`${media} flex items-center justify-center rounded-md text-muted-foreground [&_svg]:size-6`}
      >
        {icon}
      </Skeleton>
      <ItemContent className="gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3.5 w-28" />
        {lines === 3 && <Skeleton className="h-3.5 w-20" />}
      </ItemContent>
    </Item>
  )
}

/**
 * When a service doesn't answer, said the way a command would on stderr.
 * Polling carries on, so it fills in once the service is back.
 */
export function NoResponse({ name }: { name: string }) {
  return (
    <p className="font-mono text-xs text-destructive">
      {name}: no response, retrying every {POLL_INTERVAL / 1000}s
    </p>
  )
}
