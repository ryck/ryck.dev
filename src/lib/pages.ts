import {
  AudioLinesIcon,
  BookOpenTextIcon,
  BriefcaseIcon,
  CarIcon,
  ChartColumnIcon,
  FolderIcon,
  Gamepad2Icon,
  HeartPulseIcon,
  HouseIcon,
  HeadphonesIcon,
  NotebookPenIcon,
  PlaneIcon,
  ShapesIcon,
  TvIcon,
  WrenchIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { AppHotkeyId } from "@tanstack/react-hotkeys"

/** Top-level pages, with the shortcut that jumps to each one. */
export const pages = [
  { to: "/", label: "Home", icon: HouseIcon, hotkey: "nav.home" },
  {
    to: "/projects",
    label: "Projects",
    icon: FolderIcon,
    hotkey: "nav.projects",
  },
  { to: "/resume", label: "Resume", icon: BriefcaseIcon, hotkey: "nav.resume" },
  { to: "/blog", label: "Blog", icon: NotebookPenIcon, hotkey: "nav.blog" },
  { to: "/stats", label: "Stats", icon: ChartColumnIcon, hotkey: "nav.stats" },
  { to: "/icons", label: "Icons", icon: ShapesIcon, hotkey: "nav.icons" },
  { to: "/uses", label: "Uses", icon: WrenchIcon, hotkey: "nav.uses" },
  { to: "/now", label: "Now", icon: HeadphonesIcon, hotkey: "nav.now" },
] as const satisfies ReadonlyArray<{
  to: string
  label: string
  icon: LucideIcon
  hotkey: AppHotkeyId
}>

/** The pages under Stats, not in the header: each is S and a letter away. */
export const statsPages = [
  {
    to: "/stats/games",
    label: "Games",
    icon: Gamepad2Icon,
    hotkey: "stats.games",
  },
  {
    to: "/stats/music",
    label: "Music",
    icon: AudioLinesIcon,
    hotkey: "stats.music",
  },
  {
    to: "/stats/flights",
    label: "Flights",
    icon: PlaneIcon,
    hotkey: "stats.flights",
  },
  { to: "/stats/watch", label: "Watch", icon: TvIcon, hotkey: "stats.watch" },
  {
    to: "/stats/books",
    label: "Books",
    icon: BookOpenTextIcon,
    hotkey: "stats.books",
  },
  {
    to: "/stats/health",
    label: "Health",
    icon: HeartPulseIcon,
    hotkey: "stats.health",
  },
  { to: "/stats/car", label: "Car", icon: CarIcon, hotkey: "stats.car" },
] as const satisfies ReadonlyArray<{
  to: string
  label: string
  icon: LucideIcon
  hotkey: AppHotkeyId
}>
