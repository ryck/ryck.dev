import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { expect, waitFor, within } from "storybook/test"
import { atPath } from "../../.storybook/router"
import { LocalTime } from "@/components/local-time"
import { Logo } from "@/components/logo"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { ThemeToggle } from "@/components/theme-toggle"

// The pieces around every page: header, footer, logo, theme button and clock

const meta = {
  title: "Components/Site",
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** The current page is underlined; this one is on the blog. */
export const Header: Story = {
  parameters: { layout: "fullscreen", ...atPath("/blog") },
  render: () => <SiteHeader />,
}

/**
 * On a phone: the links that don't fit are behind the More button, which is
 * underlined while the current page is one of them.
 */
/** Shown on the page: laid out, and with nothing around it hiding it. */
const isVisible = (element: Element) => element.checkVisibility()

export const HeaderNarrow: Story = {
  parameters: { layout: "fullscreen", ...atPath("/now") },
  render: () => (
    <div className="w-[360px]">
      <SiteHeader />
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "Main" })
    // The header's own link, not the menu's
    await expect(nav.querySelector(":scope > a[href='/now']")).not.toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "More pages" }))
    // It renders inside the nav, so the nav's container query picks its links
    const menu = nav.querySelector<HTMLElement>("[data-slot=popover-content]")!
    // Once it has faded in
    await waitFor(async () => {
      await expect(
        within(menu).getByRole("link", { name: "Now" })
      ).toBeVisible()
      await expect(
        within(menu).getByRole("link", { name: "Uses" })
      ).toBeVisible()
    })
    // Every link is in the header or in the menu, never both, never neither
    for (const page of ["/blog", "/stats", "/now", "/uses"]) {
      const inHeader = nav.querySelector(`:scope > a[href='${page}']`)
      const inMenu = menu.querySelector(`a[href='${page}']`)
      await expect(
        [inHeader, inMenu].filter((link) => link && isVisible(link))
      ).toHaveLength(1)
    }
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(menu).not.toBeVisible())
  },
}

/** Social links show from medium screens up. */
export const Footer: Story = {
  parameters: { layout: "fullscreen" },
  render: () => <SiteFooter />,
}

export const LogoMark: Story = {
  render: () => <Logo className="size-16" />,
}

/** Steps through light, dark and the system setting. */
export const ThemeButton: Story = {
  render: () => <ThemeToggle />,
}

/** Rick's time in London, ticking each minute. */
export const Clock: Story = {
  render: () => <LocalTime className="text-sm" />,
}
