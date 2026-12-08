import { useEffect, useRef } from "react"
import { TvIcon } from "lucide-react"
import { NoArt, NowItem, insetProgress } from "@/components/now-item"
import { ItemMedia } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import type { NowWatching as Show } from "@/lib/plex"

const FLICKER_INTERVAL = 140

/**
 * A film or episode: while it's playing (`watchedAt` null), with how far in
 * on the poster and the flickering TV beside it.
 */
export function WatchingCard({
  show,
  watchedAt,
}: {
  show: Show
  watchedAt: string | null
}) {
  return (
    <NowItem
      media={
        <ItemMedia variant="image" className="relative h-24 w-16 rounded-md">
          {show.poster ? (
            <img src={show.poster} alt={`${show.title} poster`} />
          ) : (
            <NoArt>
              <TvIcon />
            </NoArt>
          )}
          {!watchedAt && (
            <Progress
              value={Math.round(show.progress * 100)}
              aria-label="Watched"
              className={insetProgress}
            />
          )}
        </ItemMedia>
      }
      link={<a href={show.url} target="_blank" rel="noopener noreferrer" />}
      title={show.title}
      details={show.details}
      extra={[show.runtime]}
      actions={!watchedAt && <TvFlicker />}
    />
  )
}

/**
 * A TV whose screen flickers like light from a film in a dark room. Plex
 * doesn't share the picture, so it follows random noise, like Spotify's
 * equalizer, and stays lit with reduced motion.
 */
export function TvFlicker() {
  const screenRef = useRef<SVGRectElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return
    const interval = setInterval(() => {
      screenRef.current?.style.setProperty(
        "opacity",
        String(0.25 + Math.random() * 0.6)
      )
    }, FLICKER_INTERVAL)
    return () => clearInterval(interval)
  }, [reducedMotion])

  // Lucide's tv icon, with its screen filled in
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
      <rect
        ref={screenRef}
        x="5"
        y="10"
        width="14"
        height="9"
        rx="0.5"
        fill="currentColor"
        stroke="none"
        opacity={0.6}
        className="transition-opacity duration-100"
      />
      <rect width="20" height="15" x="2" y="7" rx="2" />
      <polyline points="17 2 12 7 7 2" />
    </svg>
  )
}
