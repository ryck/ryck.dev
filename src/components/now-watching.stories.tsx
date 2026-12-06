import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { nowWatching } from "../../.storybook/fixtures"
import { WatchingCard } from "@/components/now-watching"

const meta = {
  title: "Components/WatchingCard",
  component: WatchingCard,
  parameters: { layout: "padded" },
  args: { show: nowWatching, watchedAt: null },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-page">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WatchingCard>

export default meta
type Story = StoryObj<typeof meta>

/** The screen flickers at random, as Plex doesn't share the picture. */
export const Playing: Story = {}

/** The last film or episode watched, with nothing on now. */
export const LastWatched: Story = {
  args: { watchedAt: "2026-12-05T22:03:00Z" },
}
