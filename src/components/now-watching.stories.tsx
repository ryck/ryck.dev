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

/** A film, with the year, the director and how long it is. */
export const Film: Story = {
  args: {
    show: {
      ...nowWatching,
      title: "Pokémon: Detective Pikachu",
      details: "2019 · Rob Letterman",
      runtime: "1h 44m",
    },
  },
}

/** Just started, so the bar has barely moved. */
export const JustStarted: Story = {
  args: { show: { ...nowWatching, progress: 0.01 } },
}

/** The credits are rolling. */
export const AlmostOver: Story = {
  args: { show: { ...nowWatching, progress: 0.99 } },
}

/** A long show and episode title, cut short rather than wrapping. */
export const LongNames: Story = {
  args: {
    show: {
      ...nowWatching,
      title: "The Lord of the Rings: The Rings of Power",
      details: "S2 E8 · Shadow and Flame, and What Came After the Fall",
    },
  },
}

/** Plex has no poster, or couldn't send it. */
export const NoPoster: Story = {
  args: { show: { ...nowWatching, poster: null } },
}
