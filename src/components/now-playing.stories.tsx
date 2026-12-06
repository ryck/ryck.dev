import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { nowPlaying } from "../../.storybook/fixtures"
import { ListeningCard } from "@/components/now-playing"

const meta = {
  title: "Components/ListeningCard",
  component: ListeningCard,
  parameters: { layout: "padded" },
  args: { track: nowPlaying, playedAt: null, since: Date.now() },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-page">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ListeningCard>

export default meta
type Story = StoryObj<typeof meta>

/** The bars follow random noise, as Spotify doesn't share the audio. */
export const Playing: Story = {}

/** The last track played, with nothing on now. */
export const LastPlayed: Story = {
  args: { playedAt: "2026-12-06T18:40:00Z" },
}
