import { cn } from "cn"
import type { CSSProperties } from "react"
import { postIcon } from "@/lib/post-icon"
import type { PostMeta } from "@/lib/posts"

/**
 * A post's hero: its icon as a faint wallpaper in three sizes, with a few
 * icons from its other topics mixed in and one icon in the accent, on a
 * soft glow. Always
 * dark, whatever the theme. Decoration, so hidden from screen readers: the
 * title is right above it.
 */

const COLUMNS = 16
const ROWS = 4
/** How many cells show one of the other topics' icons instead: 1 in 10. */
const MIX = 1 / 10
/** Each icon's size, relative to the cell's usual one. */
const SIZES = [0.7, 1, 1.3]

// The dark theme's colours, fixed so the hero is the same in both themes
const BG = "#0a0a0a"
const LINE = "#262626"
const ACCENT = "#d08700"

/** FNV-1a: a number from the slug, so each post's hero is always the same. */
function hash(text: string) {
  let value = 0x811c9dc5
  for (const char of text) {
    value ^= char.codePointAt(0) ?? 0
    value = Math.imul(value, 0x01000193)
  }
  return value >>> 0
}

/** Mulberry32: numbers from 0 to 1, the same ones for the same seed. */
function random(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type HeroPost = Pick<PostMeta, "slug" | "icon" | "tags" | "categories">

/**
 * Every cell's icon and size. The lit cell is in the right 60%, away from
 * where the title starts, and always the post's own icon, at the usual size.
 * The mixed-in icons go in shuffled cells, a fixed number of them, as random
 * ones clump.
 */
export function heroCells(post: HeroPost) {
  const { icon, related } = postIcon(post)
  const seed = hash(post.slug)
  const next = random(seed)
  const count = COLUMNS * ROWS
  const lit =
    (seed % ROWS) * COLUMNS +
    Math.floor(COLUMNS * 0.4) +
    ((seed >>> 8) % Math.ceil(COLUMNS * 0.6))

  const others = Array.from({ length: count }, (_, i) => i).filter(
    (i) => i !== lit
  )
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[others[i], others[j]] = [others[j], others[i]]
  }
  const mixed = new Map(
    related.length > 0
      ? others
          .slice(0, Math.round(count * MIX))
          .map((cell, n) => [cell, related[n % related.length]])
      : []
  )

  return Array.from({ length: count }, (_, i) => ({
    Icon: mixed.get(i) ?? icon,
    lit: i === lit,
    scale: i === lit ? 1 : SIZES[Math.floor(next() * SIZES.length)],
  }))
}

/**
 * Behind the icons: a hairline in the accent along the top, fading out to
 * the corners like the share images' top border, and a soft light in the
 * middle.
 */
const GLOW: CSSProperties = {
  backgroundImage: [
    `linear-gradient(to right, transparent 15%, ${ACCENT} 50%, transparent 85%)`,
    "radial-gradient(ellipse 70% 90% at 50% 50%, #1a1a1a, transparent 75%)",
  ].join(", "),
  backgroundSize: "100% 1px, auto",
  backgroundRepeat: "no-repeat",
}

export function PostHero({
  post,
  className,
}: {
  post: HeroPost
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative aspect-[4/1] w-full overflow-hidden rounded-lg border",
        className
      )}
      style={{ background: BG, borderColor: LINE }}
    >
      <div className="absolute inset-0" style={GLOW} />
      <div
        className="absolute inset-0 grid p-[1%]"
        style={{
          gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
          gridTemplateRows: `repeat(${ROWS}, 1fr)`,
        }}
      >
        {heroCells(post).map(({ Icon, lit, scale }, i) => (
          <div key={i} className="grid place-items-center">
            <Icon
              style={{
                color: lit ? ACCENT : LINE,
                width: `${45 * scale}%`,
                height: `${45 * scale}%`,
              }}
              // The same line at every size
              strokeWidth={1.75 / scale}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
