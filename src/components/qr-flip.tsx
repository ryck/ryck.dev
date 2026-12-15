import { useState } from "react"
import { cn } from "cn"

const avatars = [
  { src: "/images/avatars/photo.webp", alt: "Photo of me" },
  { src: "/images/avatars/cartoon.webp", alt: "Me, drawn as a cartoon" },
  { src: "/images/avatars/comic.webp", alt: "Me, drawn as a comic" },
]

/** Any avatar but the one shown last. */
function nextAvatar(last: number | undefined) {
  const choices = avatars.map((_, index) => index).filter((i) => i !== last)
  return choices[Math.floor(Math.random() * choices.length)]
}

/**
 * The vCard QR code. A double click, or a double tap, flips it over to one of
 * my avatars, never the same one twice in a row, and another flips it back.
 * It always turns the same way, and on paper it's always the QR code.
 */
export function QrFlip({ className }: { className?: string }) {
  const [turns, setTurns] = useState(0)
  const [avatar, setAvatar] = useState<number>()
  const flipped = turns % 2 === 1

  return (
    <div
      onDoubleClick={() => {
        // Picked as it turns away, so the new one is never seen swapping in
        if (!flipped) setAvatar(nextAvatar(avatar))
        setTurns(turns + 1)
      }}
      // Double taps flip it instead of zooming the page
      className={cn(
        "touch-manipulation select-none perspective-[600px]",
        className
      )}
    >
      <div
        style={{ transform: `rotateY(${turns * 180}deg)` }}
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
          {/* All three load up front, so a flip never shows an empty card */}
          {avatars.map(({ src, alt }, index) => (
            <img
              key={src}
              src={src}
              alt={alt}
              width={320}
              height={320}
              draggable={false}
              hidden={index !== (avatar ?? 0)}
              className="size-full object-cover"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
