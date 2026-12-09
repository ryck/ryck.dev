import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { mobile } from "../../../.storybook/scenarios"
import { Route } from "@/routes/stats/psn"

// The PlayStation page. Its numbers come from a server function, which
// Storybook mocks with the fixtures in .storybook/preview.tsx

const meta = {
  title: "Pages/PlayStation",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const psn = (loader?: () => unknown): Story => ({
  parameters: page(Route, { loader }),
})

export const AllStats = psn()

/** PSN can't be reached, or the token has run out. */
export const Unavailable = psn(() => ({ stats: null }))

export const Mobile: Story = { ...psn(), ...mobile }
