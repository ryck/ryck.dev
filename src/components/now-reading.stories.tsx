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

/** The first page or two. */
export const JustStarted: Story = {
  args: { book: { ...reading, page: 3, progress: 0.01 } },
}

/** A page from the end, and still live. */
export const AlmostFinished: Story = {
  args: { book: { ...reading, page: 527, progress: 0.99 } },
}

/** Not part of a series, so there's no third line. */
export const NoSeries: Story = {
  args: {
    book: {
      ...reading,
      title: "Project Hail Mary",
      author: "Andy Weir",
      series: null,
    },
  },
}

/** Hardcover doesn't know how long the edition is, so there's no page badge. */
export const UnknownLength: Story = {
  args: { book: { ...reading, pages: null } },
}

/** A long title and series, cut short rather than wrapping. */
export const LongNames: Story = {
  args: {
    book: {
      ...reading,
      title: "The Hitchhiker's Guide to the Galaxy: The Trilogy of Four Books",
      author: "Douglas Adams",
      series: "The Hitchhiker's Guide to the Galaxy #1",
    },
  },
}

/** A book with no cover. */
export const NoCover: Story = {
  args: { book: { ...reading, cover: null } },
}
