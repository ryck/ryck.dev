import { useEffect, useState } from "react"
import { cn } from "cn"
import { EighthNoteIcon } from "lucide-react"
import { NoArt, NowItem, insetProgress } from "@/components/now-item"
import { ItemMedia } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import type { NowPlaying as Track } from "@/lib/spotify"

/**
 * A Spotify track: while it's playing (`playedAt` null), with how far in on
 * the cover and a music note beside it.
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
          {track.albumArt ? (
            <img src={track.albumArt} alt={`${track.album} cover`} />
          ) : (
            <NoArt>
              <EighthNoteIcon />
            </NoArt>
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
      actions={!playedAt && <PlayingNote />}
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
 * A music note bobbing along while the song plays. It stands still with less
 * motion turned on.
 */
export function PlayingNote() {
  const reducedMotion = useReducedMotion()
  return (
    <EighthNoteIcon
      aria-hidden="true"
      className={cn(
        "size-4 text-primary",
        !reducedMotion && "animate-[note-bob_1.2s_ease-in-out_infinite]"
      )}
    />
  )
}
