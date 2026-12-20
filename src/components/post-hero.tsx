import { cn } from "cn"
import { useMemo } from "react"
import type { ReactNode } from "react"
import { encode } from "uqr"

// An abstract banner for a blog post, made from its title: a row of tiles,
// each with a shape, like a Bauhaus poster. The same title always draws the
// same picture, in white, black and the site's accent

const COLUMNS = 10
const ROWS = 1
const CELL = 120
// How far a tile reaches past its edges, to hide the seams between them
const BLEED = 1.5

// The same in both themes, except the accent, which follows the theme's own
const palette = [
  { fill: "#fff", weight: 1 },
  { fill: "#000", weight: 1 },
  { fill: "var(--primary)", weight: 1 },
]

/** FNV-1a: a 32-bit number from the title, the seed for everything else. */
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

const kinds = [
  "circle",
  "half",
  "quarter",
  "triangle",
  "stripes",
  "dots",
  "ring",
  "square",
] as const
type Kind = (typeof kinds)[number]

function pick(next: () => number, except?: string) {
  const choices = palette.filter(({ fill }) => fill !== except)
  let roll = next() * choices.reduce((sum, { weight }) => sum + weight, 0)
  for (const { fill, weight } of choices) {
    roll -= weight
    if (roll < 0) return fill
  }
  return choices[0].fill
}

/** One tile's shape, drawn in a CELL-sized square at the origin. */
function shape(kind: Kind, fill: string): ReactNode {
  const half = CELL / 2
  switch (kind) {
    case "circle":
      return <circle cx={half} cy={half} r={half * 0.8} fill={fill} />
    case "half":
      // A semicircle on one side of the tile
      return (
        <path
          d={`M0 ${CELL} A${half} ${half} 0 0 1 ${CELL} ${CELL}Z`}
          fill={fill}
        />
      )
    case "quarter":
      // A quarter circle from one corner
      return (
        <path
          d={`M0 0 L${CELL} 0 A${CELL} ${CELL} 0 0 1 0 ${CELL}Z`}
          fill={fill}
        />
      )
    case "triangle":
      return <path d={`M0 0 L${CELL} ${CELL} L0 ${CELL}Z`} fill={fill} />
    case "stripes":
      // Centred, so they look the same either way up, and line up with the
      // stripes of the tile beside them
      return [0, 1, 2].map((index) => (
        <rect
          key={index}
          x={0}
          y={CELL * (0.1 + index * 0.3)}
          width={CELL}
          height={CELL * 0.2}
          fill={fill}
        />
      ))
    case "dots":
      return [0, 1].flatMap((row) =>
        [0, 1].map((column) => (
          <circle
            key={`${row}-${column}`}
            cx={CELL * (0.28 + column * 0.44)}
            cy={CELL * (0.28 + row * 0.44)}
            r={CELL * 0.14}
            fill={fill}
          />
        ))
      )
    case "ring":
      return (
        <circle
          cx={half}
          cy={half}
          r={half * 0.62}
          fill="none"
          stroke={fill}
          strokeWidth={CELL * 0.16}
        />
      )
    case "square":
      return (
        <rect
          x={CELL * 0.22}
          y={CELL * 0.22}
          width={CELL * 0.56}
          height={CELL * 0.56}
          fill={fill}
        />
      )
    default:
      return null
  }
}

type Tile = {
  x: number
  y: number
  rotate: number
  background: string
  kind: Kind
  fill: string
}

// What each shape leaves on the tile's edges, unturned, clockwise from the
// top: "solid" when it fills the whole edge, "half" for a semicircle's flat
// side, "stripes" where the bars run off it. Edges it doesn't touch show the
// tile's background
type Edge = "solid" | "half" | "stripes" | null
const edges: Partial<Record<Kind, [Edge, Edge, Edge, Edge]>> = {
  half: [null, null, "half", null],
  quarter: ["solid", null, null, "solid"],
  triangle: [null, null, "solid", "solid"],
  stripes: [null, "stripes", null, "stripes"],
}

const RIGHT = 1
const LEFT = 3

/** What a tile shows along one edge, after turning: a pattern and a colour. */
export function edge(tile: Tile, side: number) {
  // Turning clockwise by a quarter moves what was on the left to the top
  const turns = tile.rotate / 90
  const pattern = edges[tile.kind]?.[(side - turns + 4) % 4] ?? null
  return pattern
    ? { pattern, colour: tile.fill, shape: true }
    : { pattern: "solid" as const, colour: tile.background, shape: false }
}

/**
 * How well a tile carries on from the one to its left: two semicircles that
 * make a circle, stripes that keep going, or a shape that runs into the same
 * colour. Two plain backgrounds side by side don't count.
 */
export function fit(left: Tile, right: Tile) {
  const a = edge(left, RIGHT)
  const b = edge(right, LEFT)
  if (a.colour !== b.colour || a.pattern !== b.pattern) return 0
  if (a.pattern === "half" || a.pattern === "stripes") return 3
  return a.shape || b.shape ? 2 : 0
}

// Ways to draw each tile, of which the one that fits the last best is kept
const CANDIDATES = 12

/**
 * The tiles for a title: its letters suggest the shapes, and its seed the
 * turns and colours, choosing for each tile what joins the tile before it,
 * even if that means another shape.
 */
export function heroTiles(title: string): Array<Tile> {
  const next = random(hash(title))
  // Letters only, so spaces and punctuation don't all draw the same shape
  const letters = [...title.toLowerCase()].filter((char) =>
    /\p{L}|\p{N}/u.test(char)
  )
  const offset = Math.floor(next() * kinds.length)
  const tiles: Array<Tile> = []
  for (let index = 0; index < COLUMNS * ROWS; index++) {
    const char = letters[index % Math.max(letters.length, 1)] ?? "a"
    const kind = kinds[((char.codePointAt(0) ?? 0) + offset) % kinds.length]
    const options = Array.from({ length: CANDIDATES }, (_, option) => {
      const background = pick(next)
      return {
        x: (index % COLUMNS) * CELL,
        y: Math.floor(index / COLUMNS) * CELL,
        rotate: Math.floor(next() * 4) * 90,
        background,
        // Half keep the letter's shape; the rest try any other
        kind:
          option % 2 === 0 ? kind : kinds[Math.floor(next() * kinds.length)],
        fill: pick(next, background),
      }
    })
    const previous = tiles.at(-1)
    // Joining the tile before counts most, and leaving a shape on the right
    // edge, for the next tile to pick up, a little. Keeping the letter's own
    // shape counts too, so about a third of the tiles still draw shapes that
    // stand alone, like circles and dots
    const used = (option: Tile) =>
      tiles.filter((tile) => tile.kind === option.kind).length
    // Never three of a shape in a row
    const third = (option: Tile) =>
      tiles.length >= 2 &&
      tiles.slice(-2).every((tile) => tile.kind === option.kind)
    const score = (option: Tile) =>
      (previous ? fit(previous, option) * 2 : 0) +
      (edge(option, RIGHT).shape ? 1 : 0) +
      (option.kind === kind ? 3 : 0) -
      // Each time a shape's been used already, it counts for less
      used(option) * 3 -
      (third(option) ? 100 : 0)
    // The first that scores best, so ties go the same way every time
    let best = options[0]
    for (const option of options) {
      if (score(option) > score(best)) best = option
    }
    tiles.push(best)
  }
  return tiles
}

// The three corner squares a scanner looks for, drawn as rounded eyes
const EYE = 7

/** Whether a module is part of one of the three eyes. */
function inEye(row: number, column: number, size: number) {
  const top = row < EYE
  const left = column < EYE
  return (
    (top && left) ||
    (top && column >= size - EYE) ||
    (left && row >= size - EYE)
  )
}

/**
 * A QR code for the post's address, as the last tile: round dots and rounded
 * eyes, black on white, as small as phones can still read on a screen. The
 * lowest error correction keeps a post's address to 29 by 29 dots.
 */
function QrTile({ url }: { url: string }) {
  const { data, size } = useMemo(
    () => encode(url, { ecc: "L", border: 0 }),
    [url]
  )
  // Two modules of white around it, the least a scanner needs to find it
  const unit = CELL / (size + 4)
  const at = (index: number) => (index + 2) * unit
  return (
    <>
      <rect width={CELL} height={CELL} fill="#fff" />
      {data.flatMap((row, y) =>
        row.map((dark, x) =>
          dark && !inEye(y, x, size) ? (
            <circle
              key={`${x}-${y}`}
              cx={at(x) + unit / 2}
              cy={at(y) + unit / 2}
              r={unit / 2}
              fill="#000"
            />
          ) : null
        )
      )}
      {[
        [0, 0],
        [size - EYE, 0],
        [0, size - EYE],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect
            x={at(x) + unit / 2}
            y={at(y) + unit / 2}
            width={unit * (EYE - 1)}
            height={unit * (EYE - 1)}
            rx={unit * 1.5}
            fill="none"
            stroke="#000"
            strokeWidth={unit}
          />
          <rect
            x={at(x + 2)}
            y={at(y + 2)}
            width={unit * 3}
            height={unit * 3}
            rx={unit * 0.8}
            fill="#000"
          />
        </g>
      ))}
    </>
  )
}

/**
 * The post's banner, decorative: the title beside it says what it is. The
 * last tile is a QR code for the post, for reading it on a phone.
 */
export function PostHero({
  title,
  url,
  className,
}: {
  title: string
  /** The post's full address, for the QR code */
  url: string
  className?: string
}) {
  const tiles = useMemo(() => heroTiles(title), [title])
  return (
    <svg
      viewBox={`0 0 ${COLUMNS * CELL} ${ROWS * CELL}`}
      // Phones show the middle four tiles, so they stay big enough. A ring,
      // not a border, so the tiles fill the box exactly and none is cut off
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={cn(
        "aspect-4/1 w-full rounded-lg ring-1 ring-border sm:aspect-10/1 print:hidden",
        className
      )}
    >
      {tiles.slice(0, -1).map((tile, index) => {
        const { x, y, rotate, background, kind, fill } = tile
        const centre = CELL / 2
        return (
          <g key={index} transform={`translate(${x} ${y})`}>
            {/* Tiles meet between screen pixels, where smoothing lets what's
                under an edge show through as a hairline. So each background
                reaches on under the next tile, which covers it, and each
                shape past its own tile by more than a screen pixel */}
            <rect width={CELL + BLEED} height={CELL} fill={background} />
            <g
              transform={`rotate(${rotate} ${centre} ${centre}) translate(${centre} ${centre}) scale(${(CELL + BLEED * 2) / CELL}) translate(${-centre} ${-centre})`}
            >
              {shape(kind, fill)}
            </g>
          </g>
        )
      })}
      <g transform={`translate(${(COLUMNS - 1) * CELL} ${(ROWS - 1) * CELL})`}>
        <QrTile url={url} />
      </g>
    </svg>
  )
}
