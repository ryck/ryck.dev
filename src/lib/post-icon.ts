import {
  AudioLinesIcon,
  BookOpenIcon,
  BracesIcon,
  CalendarDaysIcon,
  CameraIcon,
  CarIcon,
  ChartColumnIcon,
  CodeIcon,
  FileTextIcon,
  FilmIcon,
  Gamepad2Icon,
  GlobeIcon,
  HandIcon,
  HeartPulseIcon,
  LaptopIcon,
  ListChecksIcon,
  MapIcon,
  MessageCircleIcon,
  MonitorIcon,
  MoonIcon,
  NetworkIcon,
  NewspaperIcon,
  PaletteIcon,
  PenLineIcon,
  PlaneIcon,
  RouterIcon,
  ServerIcon,
  SmartphoneIcon,
  SunMoonIcon,
  TerminalIcon,
  TvIcon,
  UserIcon,
  WrenchIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

/**
 * The Lucide icons a post's hero can use, by Lucide's own names. A short list
 * rather than all of Lucide, which would put every icon in the bundle.
 */
export const postIcons = {
  "audio-lines": AudioLinesIcon,
  "book-open": BookOpenIcon,
  braces: BracesIcon,
  "calendar-days": CalendarDaysIcon,
  camera: CameraIcon,
  car: CarIcon,
  "chart-column": ChartColumnIcon,
  code: CodeIcon,
  "file-text": FileTextIcon,
  film: FilmIcon,
  "gamepad-2": Gamepad2Icon,
  globe: GlobeIcon,
  hand: HandIcon,
  "heart-pulse": HeartPulseIcon,
  laptop: LaptopIcon,
  "list-checks": ListChecksIcon,
  map: MapIcon,
  "message-circle": MessageCircleIcon,
  monitor: MonitorIcon,
  moon: MoonIcon,
  network: NetworkIcon,
  newspaper: NewspaperIcon,
  palette: PaletteIcon,
  "pen-line": PenLineIcon,
  plane: PlaneIcon,
  router: RouterIcon,
  server: ServerIcon,
  smartphone: SmartphoneIcon,
  "sun-moon": SunMoonIcon,
  terminal: TerminalIcon,
  tv: TvIcon,
  user: UserIcon,
  wrench: WrenchIcon,
} satisfies Record<string, LucideIcon>

export type PostIconName = keyof typeof postIcons

// Tags and categories, lowercased, to the icon that stands for them
const byTopic: Record<string, PostIconName> = {
  flighty: "plane",
  flights: "plane",
  travel: "plane",
  spotify: "audio-lines",
  music: "audio-lines",
  openobd: "car",
  obd2: "car",
  car: "car",
  kindle: "book-open",
  koreader: "book-open",
  hardcover: "book-open",
  books: "book-open",
  playstation: "gamepad-2",
  psn: "gamepad-2",
  ps5: "gamepad-2",
  games: "gamepad-2",
  plex: "tv",
  tmdb: "film",
  apple: "laptop",
  mac: "laptop",
  macbook: "laptop",
  iphone: "smartphone",
  "ipod-touch": "smartphone",
  mobile: "smartphone",
  wordpress: "pen-line",
  blogging: "pen-line",
  blogosfera: "pen-line",
  blogworks: "pen-line",
  api: "braces",
  json: "braces",
  webhook: "braces",
  "apple-health": "heart-pulse",
  health: "heart-pulse",
  accessibility: "user",
  "personal-api": "user",
  "dark-mode": "moon",
  css: "palette",
  typst: "code",
  vite: "code",
  storybook: "code",
  testing: "wrench",
  unifi: "router",
  networking: "network",
  "sky-broadband": "router",
  microblogging: "message-circle",
  web: "globe",
  internet: "globe",
  software: "monitor",
  geek: "terminal",
}

// So broad that most posts have one: they only count when nothing else does
const GENERIC = new Set(["web", "internet", "software", "geek"])

type Topics = { icon?: string; tags: Array<string>; categories: Array<string> }

const iconsFor = (topics: Array<string>) =>
  topics
    .map((topic) => byTopic[topic])
    .filter((name): name is PostIconName => name !== undefined)

/** The icons for a post's topics: the specific ones, then the broad ones. */
function topicIcons({ tags, categories }: Topics) {
  const topics = [...tags, ...categories].map((topic) => topic.toLowerCase())
  return {
    specific: iconsFor(topics.filter((topic) => !GENERIC.has(topic))),
    broad: iconsFor(topics.filter((topic) => GENERIC.has(topic))),
  }
}

const isIconName = (name: string | undefined): name is PostIconName =>
  name !== undefined && name in postIcons

/**
 * The post's icon: its frontmatter `icon` if it names one of postIcons, then
 * the first of its tags and categories that has one (a broad one like `web`
 * only if nothing else does), then a newspaper. Also
 * up to four more from its other specific topics, for designs that show several.
 */
export function postIcon(post: Topics) {
  const { specific, broad } = topicIcons(post)
  const name: PostIconName = isIconName(post.icon)
    ? post.icon
    : (specific[0] ?? broad[0] ?? "newspaper")
  // Specific topics first: nearly every post is `web`, so its globe says
  // nothing, and it's only used when there's nothing else
  const others = (topics: Array<PostIconName>) =>
    [...new Set(topics)].filter((other) => other !== name)
  const related = (
    others(specific).length > 0 ? others(specific) : others(broad)
  ).slice(0, 4)
  return {
    name,
    icon: postIcons[name],
    related: related.map((other) => postIcons[other]),
  }
}
