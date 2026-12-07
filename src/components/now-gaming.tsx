import { useEffect, useRef } from "react"
import { Gamepad2Icon } from "lucide-react"
import { NoArt, NowItem } from "@/components/now-item"
import { ItemMedia } from "@/components/ui/item"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import type { Game } from "@/lib/psn"

const PRESS_INTERVAL = 160

/** A game: while it's being played (`playedAt` null), with the pad beside it. */
export function GamingCard({ game }: { game: Game }) {
  return (
    <NowItem
      link={<a href={game.url} target="_blank" rel="noopener noreferrer" />}
      media={
        <ItemMedia variant="image" className="size-16 rounded-md">
          {game.cover ? (
            <img src={game.cover} alt={`${game.title} icon`} />
          ) : (
            <NoArt>
              <Gamepad2Icon />
            </NoArt>
          )}
        </ItemMedia>
      }
      title={game.title}
      details={game.details}
      actions={!game.playedAt && <ButtonMash />}
    />
  )
}

/**
 * A gamepad with its buttons being pressed. PSN doesn't share what's
 * pressed, so it's random, like Spotify's equalizer, and still with reduced
 * motion.
 */
function ButtonMash() {
  const buttonsRef = useRef<Array<SVGLineElement | null>>([])
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return
    const interval = setInterval(() => {
      for (const button of buttonsRef.current) {
        // A pressed button is a bigger dot
        button?.setAttribute("stroke-width", Math.random() < 0.35 ? "3.5" : "2")
      }
    }, PRESS_INTERVAL)
    return () => clearInterval(interval)
  }, [reducedMotion])

  // Lucide's gamepad-2 icon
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
      <line x1="6" x2="10" y1="11" y2="11" />
      <line x1="8" x2="8" y1="9" y2="13" />
      <line
        ref={(line) => {
          buttonsRef.current[0] = line
        }}
        x1="15"
        x2="15.01"
        y1="12"
        y2="12"
      />
      <line
        ref={(line) => {
          buttonsRef.current[1] = line
        }}
        x1="18"
        x2="18.01"
        y1="10"
        y2="10"
      />
      <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59q-.008.077-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5" />
    </svg>
  )
}
