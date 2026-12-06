import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { mocked } from "storybook/test"
import { reading } from "../../.storybook/fixtures"
import { NowReading } from "@/components/now-reading"
import { getReading } from "@/lib/hardcover"

const meta = {
  title: "Components/NowReading",
  component: NowReading,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-page">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NowReading>

export default meta
type Story = StoryObj<typeof meta>

/** A page was just turned, so it's live, with how far in it is. */
export const Reading: Story = {}

/** A book in progress, but no page turned lately: renders nothing. */
export const NotReadingNow: Story = {
  beforeEach: () => {
    mocked(getReading).mockResolvedValue({
      ...reading,
      readAt: "2026-12-05T22:40:00Z",
    })
  },
}

/** Renders nothing, so the home page simply has no section. */
export const NothingReading: Story = {
  beforeEach: () => {
    mocked(getReading).mockResolvedValue(null)
  },
}
