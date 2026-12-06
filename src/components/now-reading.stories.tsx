import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { reading } from "../../.storybook/fixtures"
import { ReadingCard } from "@/components/now-reading"

const meta = {
  title: "Components/ReadingCard",
  component: ReadingCard,
  parameters: { layout: "padded" },
  args: { book: reading, live: true },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-page">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReadingCard>

export default meta
type Story = StoryObj<typeof meta>

/** A page was just turned, so it's live, with how far in it is. */
export const Reading: Story = {}

/** A book in progress, but no page turned lately. */
export const NotReadingNow: Story = {
  args: { live: false },
}

/** The last book finished. */
export const Finished: Story = {
  args: {
    book: { ...reading, progress: 1, readAt: null, finishedAt: "2026-11-28" },
    live: false,
  },
}
