import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { mocked } from "storybook/test"
import { NowWatching } from "@/components/now-watching"
import { getNowWatching } from "@/lib/plex"

const meta = {
  title: "Components/NowWatching",
  component: NowWatching,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-page">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NowWatching>

export default meta
type Story = StoryObj<typeof meta>

/** An episode, with how far in it is. */
export const Watching: Story = {}

/** Renders nothing, so the home page simply has no section. */
export const NothingWatching: Story = {
  beforeEach: () => {
    mocked(getNowWatching).mockResolvedValue(null)
  },
}
