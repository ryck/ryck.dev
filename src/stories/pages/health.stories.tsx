import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { mobile } from "../../../.storybook/scenarios"
import { healthHistory, healthToday } from "../../../.storybook/fixtures"
import { Route } from "@/routes/stats/health"

// The Health page, from Apple Health. Its numbers come from server functions,
// which Storybook mocks with the fixtures in .storybook/preview.tsx

const meta = {
  title: "Pages/Health",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const health = (loader?: () => unknown): Story => ({
  parameters: page(Route, { loader }),
})

export const AllStats = health()

/** Before the phone has sent anything today: only the last 30 days. */
export const NothingToday = health(() => ({ today: null, days: healthHistory }))

/** No history kept yet: only today. */
export const NoHistory = health(() => ({ today: healthToday, days: [] }))

/** Nothing today and no history. */
export const Unavailable = health(() => ({ today: null, days: [] }))

export const Mobile: Story = { ...health(), ...mobile }
