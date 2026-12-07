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
  /** At the end of the card, like the equalizer. */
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
