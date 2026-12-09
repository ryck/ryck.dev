import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { mobile } from "../../../.storybook/scenarios"
import { Route } from "@/routes/stats/music"

// The Music page, from Spotify. Its numbers come from a server function, which
// Storybook mocks with the fixtures in .storybook/preview.tsx

const meta = {
  title: "Pages/Music",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const spotify = (loader?: () => unknown): Story => ({
  parameters: page(Route, { loader }),
})

export const AllStats = spotify()

/** Spotify can't be reached, or its token has been revoked. */
export const Unavailable = spotify(() => ({ wrapped: null }))

export const Mobile: Story = { ...spotify(), ...mobile }
