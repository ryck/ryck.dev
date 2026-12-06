import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  NowItem,
  POLL_INTERVAL,
  Status,
  insetProgress,
} from "@/components/now-item"
import { TerminalSection } from "@/components/terminal"
import { BarVisualizer } from "@/components/ui/bar-visualizer"
import type { BarVisualizerActions } from "@/components/ui/bar-visualizer"
import { ItemMedia } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { getNowPlaying } from "@/lib/spotify"
import type { NowPlaying as Track } from "@/lib/spotify"

const BAR_COUNT = 4
const NOISE_INTERVAL = 140
// Shown with reduced motion: still reads as an equalizer, but doesn't move
const RESTING_LEVELS = [0.55, 1, 0.75, 0.45]

/** Shows what Rick is listening to on Spotify; renders nothing when nothing is playing. */
export function NowPlaying() {
  // Fetched after load so the Spotify API never slows down the page
  const { data: track, dataUpdatedAt } = useQuery({
    queryKey: ["spotify", "now-playing"],
    queryFn: () => getNowPlaying(),
    refetchInterval: POLL_INTERVAL,
  })

  if (!track) return null

  return (
    <TerminalSection
      label="Now playing"
      command="spotify --now-playing"
      className="py-8"
      action={<Status verb="Last played" date={null} />}
    >
      <ListeningCard track={track} playedAt={null} since={dataUpdatedAt} />
    </TerminalSection>
  )
}

/**
 * A Spotify track: while it's playing (`playedAt` null), with how far in on
 * the cover and the equalizer beside it.
 */
export function ListeningCard({
  track,
  playedAt,
  since,
}: {
  track: Track
  playedAt: string | null
  /** When Spotify said how far in it was. */
  since: number
}) {
  return (
    <NowItem
      link={<a href={track.url} target="_blank" rel="noopener noreferrer" />}
      media={
        <ItemMedia variant="image" className="relative size-16 rounded-md">
          {track.albumArt && (
            <img src={track.albumArt} alt={`${track.album} cover`} />
          )}
          {!playedAt && (
            <TrackProgress
              progressMs={track.progressMs}
              durationMs={track.durationMs}
              since={since}
            />
          )}
        </ItemMedia>
      }
      title={track.title}
      details={track.artists}
      live={!playedAt && <NoiseBars />}
    />
  )
}

/**
 * How far into the track, moving on every second from where Spotify said it
 * was, so it doesn't jump between checks.
 */
function TrackProgress({
  progressMs,
  durationMs,
  since,
}: {
  progressMs: number
  durationMs: number
  since: number
}) {
  const [now, setNow] = useState(since)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const played = Math.min(progressMs + Math.max(now - since, 0), durationMs)
  return (
    <Progress
      value={Math.round((played / durationMs) * 100)}
      aria-label="Played"
      className={insetProgress}
    />
  )
}

/**
 * Spotify doesn't share the audio, so the bars follow random noise instead.
 * The visualizer's release smoothing makes them jump up and fall back like a
 * real equalizer, and it stops painting while off screen.
 */
export function NoiseBars() {
  const actionsRef = useRef<BarVisualizerActions>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return
    const interval = setInterval(() => {
      actionsRef.current?.paint(
        Array.from({ length: BAR_COUNT }, () => 0.25 + Math.random() * 0.75)
      )
    }, NOISE_INTERVAL)
    return () => clearInterval(interval)
  }, [reducedMotion])

  return (
    <BarVisualizer
      aria-hidden="true"
      actionsRef={actionsRef}
      levels={reducedMotion ? RESTING_LEVELS : undefined}
      barCount={BAR_COUNT}
      align="end"
      minLevel={0.2}
      className="h-3.5 w-4.5 text-primary [--bar-gap:2px] [--bar-radius:1px] [--bar-width:3px]"
    />
  )
}
