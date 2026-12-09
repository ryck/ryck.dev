import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { mobile } from "../../../.storybook/scenarios"
import { Route } from "@/routes/stats/watch"

// The Films & TV page, from Plex. Its numbers come from a server function, which
// Storybook mocks with the fixtures in .storybook/preview.tsx

const meta = {
  title: "Pages/Films & TV",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const plex = (loader?: () => unknown): Story => ({
  parameters: page(Route, { loader }),
})

export const AllStats = plex()

/** The server at home can't be reached. */
export const Unavailable = plex(() => ({ stats: null }))

export const Mobile: Story = { ...plex(), ...mobile }
