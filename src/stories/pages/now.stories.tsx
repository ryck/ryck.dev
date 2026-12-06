import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { mocked } from "storybook/test"
import { nowPlaying, nowWatching } from "../../../.storybook/fixtures"
import { page } from "../../../.storybook/router"
import { light, mobile } from "../../../.storybook/scenarios"
import { getWatching } from "@/lib/plex"
import { getListening } from "@/lib/spotify"
import { Route } from "@/routes/now"

const meta = {
  title: "Pages/Now",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Playing on Spotify and Plex right now (from the fixtures in .storybook/preview.tsx). */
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
  },
}

/** Neither service answers. */
export const Unavailable: Story = {
  beforeEach: () => {
    mocked(getListening).mockResolvedValue(null)
    mocked(getWatching).mockResolvedValue(null)
  },
}

export const Mobile: Story = { ...Default, ...mobile }

export const LightTheme: Story = { ...Default, ...light }
