import { useAppHotkeys, useHotkey } from "@tanstack/react-hotkeys"
import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { getReducedMotion } from "@/lib/motion"

// JPEGs, 512px; `pnpm avatars` makes them
const avatar = (style: string, alt: string) => ({
  style,
  src: `/images/avatars/avatar_${style}.jpg`,
  alt,
})

/** The avatars the QR code flips to, in the order they were added. */
export const avatars = [
  avatar("vector_cartoon", "Me, as a vector cartoon"),
  avatar("caricature", "Me, as a caricature"),
  avatar("anime", "Me, drawn as anime"),
  avatar("graphite_sketch", "Me, in a graphite sketch"),
  avatar("watercolor", "Me, in watercolour"),
  avatar("pop_art", "Me, as pop art"),
  avatar("low_poly", "Me, in low poly"),
  avatar("chibi", "Me, drawn as a chibi"),
  avatar("minimalist_line_art", "Me, in minimalist line art"),
  avatar("neon_synthwave", "Me, lit by retro neon"),
  avatar("stencil_grunge", "Me, in ink splatters"),
  avatar("abstract_painting", "Me, as an expressionist painting"),
  avatar("doodle", "Me, as a doodle"),
  avatar("pixel_art", "Me, in pixel art"),
  avatar("lego", "Me, as a LEGO minifigure"),
  avatar("3d_cartoon", "Me, as a 3D cartoon"),
  avatar("sumi_e_ink", "Me, in sumi-e ink"),
  avatar("comic_book", "Me, as a comic book hero"),
  avatar("stained_glass", "Me, in a stained glass window"),
  avatar("holographic_wireframe", "Me, as a holographic wireframe"),
  avatar("claymation", "Me, in claymation"),
  avatar("vintage_1950s", "Me, in a 1950s advert"),
  avatar("blueprint", "Me, as a blueprint"),
  avatar("origami", "Me, framed in origami"),
  avatar("embroidery", "Me, embroidered"),
  avatar("japanese_manga", "Me, drawn as manga"),
  avatar("comic_noir", "Me, in a noir comic"),
  avatar("cubist", "Me, as a cubist painting"),
  avatar("astronaut", "Me, as an astronaut"),
  avatar("vaporwave", "Me, in vaporwave"),
  avatar("graffiti", "Me, sprayed as graffiti"),
]

/** Any avatar but the one given, so it's never the same one twice in a row. */
function pickAvatar(except?: number) {
  const choices = avatars.map((_, index) => index).filter((i) => i !== except)
  return choices[Math.floor(Math.random() * choices.length)]
}

/** Downloads an avatar ahead, so the flip that shows it never shows a blank. */
function preload(index: number) {
  const image = new Image()
  image.fetchPriority = "low"
  image.src = avatars[index].src
}

/**
 * The vCard QR code. A double click, or a double tap, flips it over to one of
 * my avatars, never the same one twice in a row, and another flips it back.
 * Q does the same from the keyboard.
 * It always turns the same way, and on paper it's always the QR code.
 */
export function QrFlip({ className }: { className?: string }) {
  const [turns, setTurns] = useState(0)
  // The avatar on the back, only while it's turned or turning. View
  // transitions (theme and page changes) snapshot the page flat, which can
  // show a back face through the front, so the back stays empty otherwise
  const [shown, setShown] = useState<number>()
  // The next one, picked and downloaded before it's needed
  const upcoming = useRef<number>(undefined)
  const flipped = turns % 2 === 1
  // Hovered, whichever side is up, so the tooltip shows as soon as it turns
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    upcoming.current = pickAvatar()
    preload(upcoming.current)
  }, [])

  const flip = () => {
    if (!flipped) {
      const next = upcoming.current ?? pickAvatar()
      setShown(next)
      upcoming.current = pickAvatar(next)
      preload(upcoming.current)
    } else if (getReducedMotion()) {
      // No turn to wait for, so the back empties now
      setShown(undefined)
    }
    setTurns((count) => count + 1)
  }
  useHotkey(useAppHotkeys()["resume.flip"], flip)

  return (
    // Turned over, the avatar's description shows on hover too
    <Tooltip
      open={hovered && flipped && shown !== undefined}
      onOpenChange={setHovered}
    >
      <TooltipTrigger
        // A double click is how it turns, so a click mustn't close the tooltip
        closeOnClick={false}
        render={<div />}
        onDoubleClick={flip}
        // Double taps flip it instead of zooming the page
        className={cn(
          "touch-manipulation select-none perspective-[600px]",
          flipped && "cursor-help",
          className
        )}
      >
        <div
          style={{ transform: `rotateY(${turns * 180}deg)` }}
          onTransitionEnd={(event) => {
            // Back on the QR code: empty the back until the next flip
            if (event.target === event.currentTarget && !flipped) {
              setShown(undefined)
            }
          }}
          className="relative size-full transition-transform duration-700 ease-in-out transform-3d motion-reduce:transition-none print:transform-none!"
        >
          {/* Dark on white so cameras read it */}
          <img
            src="/QR-vCard.svg"
            alt="QR code with my contact card"
            aria-hidden={flipped || undefined}
            width={400}
            height={400}
            draggable={false}
            className="size-full rounded-lg bg-white p-1.5 backface-hidden sm:p-2 print:p-1.5"
          />
          <div
            aria-hidden={!flipped || undefined}
            className="absolute inset-0 rotate-y-180 overflow-hidden rounded-lg backface-hidden print:hidden"
          >
            {shown !== undefined && (
              <img
                src={avatars[shown].src}
                alt={avatars[shown].alt}
                width={512}
                height={512}
                draggable={false}
                className="size-full object-cover"
              />
            )}
          </div>
        </div>
      </TooltipTrigger>
      {shown !== undefined && (
        // The image's alt already says it, so screen readers skip this copy
        <TooltipContent aria-hidden>{avatars[shown].alt}</TooltipContent>
      )}
    </Tooltip>
  )
}
