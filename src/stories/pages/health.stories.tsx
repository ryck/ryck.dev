import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { mobile } from "../../../.storybook/scenarios"
import {
  healthHistory,
  healthHistoryWithout,
  healthToday,
} from "../../../.storybook/fixtures"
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

/** No latest numbers, as when the store can't be read: only the last 30 days. */
export const NothingToday = health(() => ({ today: null, days: healthHistory }))

/** After midnight, before the first export: yesterday's last numbers. */
export const Yesterday = health(() => ({
  today: {
    ...healthToday,
    date: "2026-11-14",
    updatedAt: "2026-11-14T22:47:00Z",
    daysAgo: 1,
  },
  days: healthHistory,
}))

/**
 * The phone sent nothing for three days: the last numbers, under their date,
 * and those days as gaps at the end of the charts.
 */
export const DaysOld = health(() => ({
  today: {
    ...healthToday,
    date: "2026-11-12",
    updatedAt: "2026-11-12T18:20:00Z",
    daysAgo: 3,
  },
  days: healthHistoryWithout(["2026-11-12", "2026-11-13", "2026-11-14"]),
}))

/**
 * Days with nothing kept, longer than an export's week, so never filled in:
 * gaps in the charts, and the ticks still a week apart.
 */
export const MissedDays = health(() => ({
  today: healthToday,
  days: healthHistoryWithout(["2026-10-27", "2026-10-28", "2026-10-29"]).map(
    ({ sleepMinutes, ...day }) =>
      // A night the watch was off: that day's numbers, but no sleep
      day.date === "2026-11-04" ? day : { ...day, sleepMinutes }
  ),
}))

/** No history kept yet: only today. */
export const NoHistory = health(() => ({ today: healthToday, days: [] }))

/** Nothing today and no history. */
export const Unavailable = health(() => ({ today: null, days: [] }))

export const Mobile: Story = { ...health(), ...mobile }
