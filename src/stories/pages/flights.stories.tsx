import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { mobile } from "../../../.storybook/scenarios"
import { Route } from "@/routes/stats/flights"

// The Flights page. Its numbers come from a server function, which
// Storybook mocks with the fixtures in .storybook/preview.tsx

const meta = {
  title: "Pages/Flights",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const flights = (loader?: () => unknown): Story => ({
  parameters: page(Route, { loader }),
})

export const AllStats = flights()

/** Before the first push from Flighty, or one without the details. */
export const Unavailable = flights(() => ({ stats: null }))

export const Mobile: Story = { ...flights(), ...mobile }
