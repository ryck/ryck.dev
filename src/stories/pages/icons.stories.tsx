import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { page } from "../../../.storybook/router"
import { light, mobile } from "../../../.storybook/scenarios"
import { Route } from "@/routes/icons"

const meta = {
  title: "Pages/Icons",
  parameters: { layout: "fullscreen", ...page(Route) },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const icons = (query: Record<string, string>): Story => ({
  parameters: page(Route, { query }),
})

/** The Lucide tab, with the customizer and categories beside it. */
export const Default: Story = {}

/** The animated set, which keeps its own colours: only the size applies. */
export const Animated = icons({ set: "animated" })

/** Names first, then tags: the eight moon phases, then what's tagged "moon". */
export const Search = icons({ q: "moon" })

export const Category = icons({ category: "weather" })

/** Nothing here, but a match on the other tab, offered instead. */
export const NoResults = icons({ q: "flame embers" })

/** An icon opened from the grid, with its pull request in review. */
export const Details = icons({ icon: "moon-waxing-gibbous" })

/** An icon that's in Lucide Lab now. */
export const DetailsInLucide = icons({ icon: "daffodil" })

/** An animated icon, which has no Lucide status or metadata. */
export const DetailsAnimated = icons({ set: "animated", icon: "ghost-float" })

export const Mobile: Story = { ...Default, ...mobile }

export const LightTheme: Story = { ...Default, ...light }
