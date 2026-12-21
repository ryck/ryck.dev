/** Where an icon stands in Lucide: released, or a pull request in review. */
export type LucideStatus = {
  state: "released" | "review"
  /** The pull request on lucide-icons/lucide that added it */
  pr: number
  /** In Lucide Lab, the set for icons outside Lucide's own scope */
  lab?: boolean
}

export type Icon = {
  name: string
  svg: string
  set: "lucide" | "animated"
  /** Words it's found by, as in Lucide's metadata */
  tags: Array<string>
  categories: Array<string>
  /** What it's for, from Lucide's metadata */
  purposes: Array<string>
  /** Only for icons drawn for Lucide; the rest are just mine */
  lucide?: LucideStatus
}

// Metadata in Lucide's format, next to each SVG: tags, categories, use cases
type Metadata = {
  tags?: Array<string>
  categories?: Array<string>
  "use-cases"?: Array<string>
}

const metadataFiles = import.meta.glob<Metadata>(
  "/src/content/icons/lucide/*.json",
  { import: "default", eager: true }
)

// My pull requests to Lucide, by icon. Statuses as of December 2026
const released = (pr: number, lab?: boolean): LucideStatus => ({
  state: "released",
  pr,
  lab,
})
const review = (pr: number): LucideStatus => ({ state: "review", pr })
const statuses: Record<string, LucideStatus> = {
  "equal-approximately-not": released(4802),
  tombstone: released(4929),
  "calendar-arrow-left": released(5080),
  "calendar-arrow-right": released(5080),
  daffodil: released(5121, true),
  "thermometer-full": review(5412),
  "thermometer-high": review(5412),
  "thermometer-medium": review(5412),
  "thermometer-low": review(5412),
  "moon-new": review(5443),
  "moon-waxing-crescent": review(5443),
  "moon-first-quarter": review(5443),
  "moon-waxing-gibbous": review(5443),
  "moon-full": review(5443),
  "moon-waning-gibbous": review(5443),
  "moon-last-quarter": review(5443),
  "moon-waning-crescent": review(5443),
}

const lucideFiles = import.meta.glob<string>(
  "/src/content/icons/lucide/*.svg",
  {
    query: "?raw",
    import: "default",
    eager: true,
  }
)

const animatedFiles = import.meta.glob<string>(
  "/src/content/icons/animated/*.svg",
  { query: "?raw", import: "default", eager: true }
)

const camelCase = (value: string) =>
  value.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

/** `money-box` → `MoneyBoxIcon` */
const componentName = (name: string) =>
  `${camelCase(name).replace(/^./, (letter) => letter.toUpperCase())}Icon`

/** `overflow:visible;stroke-width:2` → `{{ overflow: "visible", strokeWidth: "2" }}` */
function styleObject(css: string) {
  const entries = css
    .split(";")
    .map((rule) => rule.split(":").map((part) => part.trim()))
    .filter(([property, value]) => property && value)
    .map(([property, value]) => `${camelCase(property)}: "${value}"`)
  return `{{ ${entries.join(", ")} }}`
}

/** Turns an SVG file into a React component that passes its props to the <svg>. */
export function toJsx(name: string, svg: string) {
  let markup = svg
    .replace(/\sclass=/g, " className=")
    .replace(
      /\s([a-z]+(?:-[a-z]+)+)=/g,
      (_, attribute: string) => ` ${camelCase(attribute)}=`
    )
    .replace(
      /style="([^"]*)"/g,
      (_, css: string) => `style=${styleObject(css)}`
    )
    .replace(/<style>([\s\S]*?)<\/style>/g, "<style>{`$1`}</style>")

  // Spread the props last on the root, so size, className and so on win
  const openingEnd = markup.indexOf(">")
  const multiline = markup.slice(0, openingEnd).includes("\n")
  markup = multiline
    ? `${markup.slice(0, openingEnd)}  {...props}\n${markup.slice(openingEnd)}`
    : `${markup.slice(0, openingEnd)} {...props}${markup.slice(openingEnd)}`

  const body = markup
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n")

  return `import type { SVGProps } from "react"

export function ${componentName(name)}(props: SVGProps<SVGSVGElement>) {
  return (
${body}
  )
}
`
}

function toIcons(files: Record<string, string>, set: Icon["set"]): Array<Icon> {
  return Object.entries(files)
    .map(([path, raw]) => {
      const name = path.slice(path.lastIndexOf("/") + 1, -".svg".length)
      const metadata = metadataFiles[path.replace(/\.svg$/, ".json")] ?? {}
      return {
        name,
        svg: raw.trim(),
        set,
        tags: metadata.tags ?? [],
        categories: metadata.categories ?? [],
        purposes: metadata["use-cases"] ?? [],
        lucide: statuses[name],
      }
    })
    .toSorted((a, b) => a.name.localeCompare(b.name))
}

/** Lucide-style icons: some in Lucide, some in review, a few just mine. */
export const lucideIcons = toIcons(lucideFiles, "lucide")

/** Animated icons based on Lucide ones, with their own colours and motion. */
export const animatedIcons = toIcons(animatedFiles, "animated")

export const allIcons = [...lucideIcons, ...animatedIcons]

/** Each category with how many icons are in it, most first. */
export function iconCategories(icons: Array<Icon>) {
  const counts = new Map<string, number>()
  for (const icon of icons) {
    for (const category of icon.categories) {
      counts.set(category, (counts.get(category) ?? 0) + 1)
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

// "moon full", "moon-full" and "moonfull" all find moon-full
const normalize = (value: string) => value.toLowerCase().replace(/[\s_-]+/g, "")

/**
 * How well an icon matches a search, or 0 for no match: its name first,
 * then a tag or category, so "moon" lists the moons before what's tagged
 * "night". Every word has to match something.
 */
export function iconScore(icon: Icon, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 1
  const name = normalize(icon.name)
  const whole = normalize(query)
  if (name === whole) return 100
  if (name.startsWith(whole)) return 80
  if (name.includes(whole)) return 60
  let score = 0
  for (const word of words) {
    const part = normalize(word)
    if (name.includes(part)) score += 20
    else if (icon.tags.some((tag) => normalize(tag) === part)) score += 10
    else if (icon.tags.some((tag) => normalize(tag).includes(part))) score += 6
    else if (icon.categories.some((category) => category.includes(part)))
      score += 4
    else return 0
  }
  return score
}

/** The icons matching a search, best first, otherwise in name order. */
export function searchIcons(icons: Array<Icon>, query: string) {
  return icons
    .map((icon) => ({ icon, score: iconScore(icon, query) }))
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
    .map(({ icon }) => icon)
}

export type Customization = {
  /** A CSS colour, or undefined for currentColor */
  color?: string
  strokeWidth: number
  size: number
}

export const defaultCustomization: Customization = { strokeWidth: 2, size: 24 }

/**
 * The SVG with a customization written into its root: size, and for Lucide
 * icons stroke width and colour. Animated icons keep their own colours.
 */
export function customizeSvg(
  icon: Icon,
  { color, strokeWidth, size }: Customization
) {
  const openingEnd = icon.svg.indexOf(">")
  let root = icon.svg.slice(0, openingEnd)
  const set = (attribute: string, value: string) => {
    const pattern = new RegExp(`(\\s${attribute}=")[^"]*"`)
    root = pattern.test(root)
      ? root.replace(pattern, `$1${value}"`)
      : `${root} ${attribute}="${value}"`
  }
  set("width", String(size))
  set("height", String(size))
  if (icon.set === "lucide") {
    set("stroke-width", String(strokeWidth))
    if (color) set("stroke", color)
  }
  return root + icon.svg.slice(openingEnd)
}
