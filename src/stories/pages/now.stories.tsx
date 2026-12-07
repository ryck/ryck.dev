import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { mocked } from "storybook/test"
import { nowPlaying, nowWatching, reading } from "../../../.storybook/fixtures"
import { page } from "../../../.storybook/router"
import { light, mobile } from "../../../.storybook/scenarios"
import { getReading } from "@/lib/hardcover"
import { getWatching } from "@/lib/plex"
import { getGaming } from "@/lib/psn"
import { getListening } from "@/lib/spotify"
import { Route } from "@/routes/now"

const meta = {
  title: "Pages/Now",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Playing on Spotify and Plex, and a book being read, right now (from the fixtures in .storybook/preview.tsx). */
export const Default: Story = {}

/** Nothing on, so each shows the last thing played, with when. */
export const LastPlayed: Story = {
  beforeEach: () => {
    mocked(getListening).mockResolvedValue({
      ...nowPlaying,
      playedAt: "2026-12-05T21:14:00Z",
    })
    mocked(getWatching).mockResolvedValue({
      ...nowWatching,
      progress: 1,
      watchedAt: "2026-12-05T19:02:00Z",
    })
    mocked(getReading).mockResolvedValue({
      ...reading,
      progress: 1,
      readAt: null,
      finishedAt: "2026-11-28",
    })
  },
}

/** A book in progress, but no page turned lately, so it shows when it was last read. */
export const ReadingPaused: Story = {
  beforeEach: () => {
    mocked(getReading).mockResolvedValue({
      ...reading,
      readAt: "2026-12-05T22:40:00Z",
    })
  },
}

/** None of the services answer. */
export const Unavailable: Story = {
  beforeEach: () => {
    mocked(getListening).mockResolvedValue(null)
    mocked(getWatching).mockResolvedValue(null)
    mocked(getReading).mockResolvedValue(null)
    mocked(getGaming).mockResolvedValue(null)
  },
}

// A request that never answers
const never = () => new Promise<never>(() => {})

/** Still waiting on every service, so each card is a skeleton with its icon. */
export const Loading: Story = {
  beforeEach: () => {
    mocked(getListening).mockImplementation(never)
    mocked(getWatching).mockImplementation(never)
    mocked(getReading).mockImplementation(never)
    mocked(getGaming).mockImplementation(never)
  },
}

export const Mobile: Story = { ...Default, ...mobile }

export const LightTheme: Story = { ...Default, ...light }
