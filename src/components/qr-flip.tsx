import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { getReducedMotion } from "@/lib/motion"

// Each comes as .webp and .jpg, 512px; `pnpm avatars` makes them
const avatar = (style: string, alt: string) => ({
  src: `/images/avatars/avatar_${style}`,
  alt,
})

// avatar_photo, avatar_cartoon and avatar_comic are kept, but not shown
const avatars = [
  avatar("photo_style", "Me, in a studio portrait"),
  avatar("vector_cartoon", "Me, as a vector cartoon"),
  avatar("caricature", "Me, as a caricature"),
  avatar("anime", "Me, drawn as anime"),
  avatar("graphite_sketch", "Me, in a graphite sketch"),
  avatar("watercolor", "Me, in watercolour"),
  avatar("pop_art", "Me, as pop art"),
  avatar("low_poly", "Me, in low poly"),
  avatar("chibi", "Me, drawn as a chibi"),
  avatar("minimalist_line_art", "Me, in minimalist line art"),
  avatar("neon_synthwave", "Me, in neon synthwave"),
  avatar("stencil_grunge", "Me, as a grunge stencil"),
  avatar("abstract_painting", "Me, as an abstract painting"),
  avatar("doodle", "Me, as a doodle"),
  avatar("stained_glass_mosaic", "Me, in stained glass"),
  avatar("pixel_art", "Me, in pixel art"),
  avatar("photorealistic", "Me, in a photo"),
  avatar("vector_illustration", "Me, as a vector illustration"),
  avatar("neon_cyberpunk", "Me, lit by cyberpunk neon"),
  avatar("stencil", "Me, as a black and white stencil"),
  avatar("lego", "Me, as a LEGO minifigure"),
  avatar("3d_cartoon", "Me, as a 3D cartoon"),
  avatar("sumi_e_ink", "Me, in sumi-e ink"),
  avatar("comic_book", "Me, as a comic book hero"),
  avatar("stained_glass", "Me, in a stained glass window"),
  avatar("holographic_wireframe", "Me, as a holographic wireframe"),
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
  // The WebP, as the <picture> below picks in every current browser
  image.src = `${avatars[index].src}.webp`
}

/**
 * The vCard QR code. A double click, or a double tap, flips it over to one of
 * my avatars, never the same one twice in a row, and another flips it back.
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
        onDoubleClick={() => {
          if (!flipped) {
            const next = upcoming.current ?? pickAvatar()
            setShown(next)
            upcoming.current = pickAvatar(next)
            preload(upcoming.current)
          } else if (getReducedMotion()) {
            // No turn to wait for, so the back empties now
            setShown(undefined)
          }
          setTurns(turns + 1)
        }}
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
              <picture>
                <source
                  srcSet={`${avatars[shown].src}.webp`}
                  type="image/webp"
                />
                <img
                  src={`${avatars[shown].src}.jpg`}
                  alt={avatars[shown].alt}
                  width={512}
                  height={512}
                  draggable={false}
                  className="size-full object-cover"
                />
              </picture>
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
