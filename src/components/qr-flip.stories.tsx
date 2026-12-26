import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { expect } from "storybook/test"
import { avatars, QrFlip } from "@/components/qr-flip"

const meta = {
  title: "Components/QR Flip",
  component: QrFlip,
  args: { className: "size-32" },
  parameters: { layout: "centered" },
} satisfies Meta<typeof QrFlip>

export default meta
type Story = StoryObj<typeof meta>

/** Click it for an avatar, and again to flip back. */
export const Default: Story = {}

/** Q flips it from the keyboard, and Q again flips it back. */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    const qr = canvas.getByAltText("QR code with my contact card")
    await userEvent.keyboard("q")
    await expect(qr).toHaveAttribute("aria-hidden", "true")
    await userEvent.keyboard("q")
    await expect(qr).not.toHaveAttribute("aria-hidden")
  },
}

/** Every avatar style the QR code can flip to, with its alt text. */
export const Avatars: Story = {
  parameters: { layout: "padded" },
  render: () => (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-sm text-muted-foreground">
        {avatars.length} styles, from public/images/avatars
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3">
        {avatars.map(({ style, src, alt }) => (
          <li key={style}>
            <figure className="flex flex-col gap-1.5">
              <img
                src={src}
                alt={alt}
                width={512}
                height={512}
                loading="lazy"
                className="aspect-square w-full rounded-lg border object-cover"
              />
              <figcaption className="flex flex-col gap-0.5">
                <code className="truncate text-xs">{style}</code>
                <span className="text-xs text-muted-foreground">{alt}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </div>
  ),
}
