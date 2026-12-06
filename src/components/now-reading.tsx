import { useEffect, useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  NowItem,
  POLL_INTERVAL,
  Status,
  insetProgress,
} from "@/components/now-item"
import { TerminalSection } from "@/components/terminal"
import { ItemMedia } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { getReading } from "@/lib/hardcover"
import type { Reading } from "@/lib/hardcover"

// A book takes weeks, so it only counts as live while pages are turning
const LIVE_FOR = 15 * 60_000

/** Whether a page was turned in the last few minutes, as of `now`. */
export const isReadingNow = (book: Reading, now: number) =>
  book.readAt !== null && now - new Date(book.readAt).getTime() < LIVE_FOR

/**
 * Shows the book Rick is reading on his Kindle; renders nothing unless a page
 * was turned in the last few minutes.
 */
export function NowReading() {
  // Fetched after load so Hardcover never slows down the page. The same
  // query as /now, so going between them doesn't ask twice
  const { data: book, dataUpdatedAt } = useQuery({
    queryKey: ["hardcover", "reading"],
    queryFn: () => getReading(),
    refetchInterval: POLL_INTERVAL,
  })

  if (!book || !isReadingNow(book, dataUpdatedAt)) return null

  return (
    <TerminalSection
      label="Now reading"
      command="hardcover --now-reading"
      className="py-8"
      action={<Status verb="Last read" date={null} />}
    >
      <ReadingCard book={book} live />
    </TerminalSection>
  )
}

/**
 * A book: while it's being read (`finishedAt` null), with how far in on the
 * cover, and a page turning beside it while it's `live`.
 */
export function ReadingCard({ book, live }: { book: Reading; live: boolean }) {
  const reading = !book.finishedAt
  return (
    <NowItem
      link={<a href={book.url} target="_blank" rel="noopener noreferrer" />}
      media={
        <ItemMedia variant="image" className="relative h-24 w-16 rounded-md">
          {book.cover && <img src={book.cover} alt={`${book.title} cover`} />}
          {reading && (
            <Progress
              value={Math.round(book.progress * 100)}
              aria-label="Read"
              className={insetProgress}
            />
          )}
        </ItemMedia>
      }
      title={book.title}
      details={[book.author, book.series].filter(Boolean).join(" · ")}
      live={live && <PageTurn />}
    />
  )
}

/**
 * An open book turning a page every few seconds, like someone reading: over
 * to the left, a moment there, and back again.
 * Hardcover only hears about pages now and then, so the timing is made up,
 * like Spotify's equalizer, and the page stays put with reduced motion.
 */
function PageTurn() {
  const pageRef = useRef<SVGPathElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return
    let timer: ReturnType<typeof setTimeout>
    const turn = () => {
      // Folds over the spine and back, easing in and out of each turn
      pageRef.current?.animate(
        [
          { transform: "scaleX(1)", easing: "ease-in-out" },
          { transform: "scaleX(-1)", offset: 0.4 },
          { transform: "scaleX(-1)", offset: 0.6, easing: "ease-in-out" },
          { transform: "scaleX(1)" },
        ],
        { duration: 1800 }
      )
      timer = setTimeout(turn, 3000 + Math.random() * 3000)
    }
    timer = setTimeout(turn, 1000)
    return () => clearTimeout(timer)
  }, [reducedMotion])

  // Lucide's book-open-text icon, with a blank page on top of the right one.
  // It's filled with the card's colour, so it hides the text it lies on:
  // turning shows the right page's text and covers the left's, then back
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4.5 text-primary"
    >
      <path d="M12 7v14" />
      <path d="M16 12h2" />
      <path d="M16 8h2" />
      <path d="M6 12h2" />
      <path d="M6 8h2" />
      <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
      <path
        ref={pageRef}
        d="M12 7a4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3z"
        className="fill-card"
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  )
}
