import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { game } from "../../.storybook/fixtures"
import { GamingCard } from "@/components/now-gaming"

const meta = {
  title: "Components/GamingCard",
  component: GamingCard,
  parameters: { layout: "padded" },
  args: { game },
  decorators: [
    (Story) => (
      <div className="mx-auto max-w-page">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GamingCard>

export default meta
type Story = StoryObj<typeof meta>

/** A game being played, with the pad's buttons being pressed. */
export const Playing: Story = {}

/** The last game played, with nothing on now. */
export const LastPlayed: Story = {
  args: { game: { ...game, playedAt: "2026-12-04T16:54:00Z" } },
}

/** Less than an hour in, so only minutes. */
export const JustStarted: Story = {
  args: { game: { ...game, details: "PS5 · 42m played" } },
}

/** A PS4 game, played on the PS5. */
export const Ps4Game: Story = {
  args: {
    game: {
      ...game,
      title: "Galak-Z",
      details: "PS4 · 234h 15m played",
      playedAt: "2026-10-14T21:15:18Z",
    },
  },
}

/** A game with no icon. */
export const NoCover: Story = {
  args: { game: { ...game, cover: null } },
}
