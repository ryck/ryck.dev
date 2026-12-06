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
