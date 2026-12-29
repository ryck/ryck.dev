import { useEffect, useId, useLayoutEffect, useRef } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { EllipsisIcon } from "lucide-react"
import { cn } from "cn"
import { CommandMenu } from "@/components/command-menu"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"

// Each link shows in the header while the nav has room for it, and in the
// "More" menu when it doesn't. The widths are the nav's own (a container
// query), for every link before it to fit too, with the More button where it
// shows: six links need about 22rem, four and the button about 16.5rem, and
// three and the button about 12.6rem
const navItems = [
  { to: "/projects", label: "Projects" },
  { to: "/resume", label: "Resume" },
  {
    to: "/blog",
    label: "Blog",
    inline: "@max-[13rem]/nav:hidden",
    menu: "@min-[13rem]/nav:hidden",
  },
  {
    to: "/stats",
    label: "Stats",
    inline: "@max-[17rem]/nav:hidden",
    menu: "@min-[17rem]/nav:hidden",
  },
  {
    to: "/now",
    label: "Now",
    inline: "@max-[22.5rem]/nav:hidden",
    menu: "@min-[22.5rem]/nav:hidden",
  },
  {
    to: "/uses",
    label: "Uses",
    inline: "@max-[22.5rem]/nav:hidden",
    menu: "@min-[22.5rem]/nav:hidden",
  },
] as const

/** Shown while any link is in the menu: the widest link's width. */
const moreButton = "@min-[22.5rem]/nav:hidden"

/** A link that's shown, not one moved into the menu. */
const isShown = (element: HTMLElement) =>
  element.offsetWidth > 0 && !element.closest("[popover]")

/**
 * Moves the nav's shared underline to the current page's link, and keeps it
 * there as the links change size. It's placed once without a transition, then
 * marked ready so later moves slide (see .nav-indicator in styles.css).
 */
function useNavIndicator() {
  const nav = useRef<HTMLElement>(null)
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  useLayoutEffect(() => {
    const element = nav.current
    if (!element) return
    const place = () => {
      // The current page's link, or the More button when it's in the menu
      const current = [
        ...element.querySelectorAll<HTMLElement>("a[data-status=active]"),
      ]
      const active =
        current.find(isShown) ??
        (current.length > 0
          ? element.querySelector<HTMLElement>("[data-more]")
          : null)
      // With no current page it shrinks where it was, rather than vanishing
      element.style.setProperty("--indicator-scale", active ? "1" : "0")
      if (active) {
        element.style.setProperty("--indicator-left", `${active.offsetLeft}px`)
        element.style.setProperty(
          "--indicator-width",
          `${active.offsetWidth}px`
        )
      }
      if (!element.dataset.indicator) {
        element.dataset.indicator = "placed"
        // Applied in a later frame, so the first placement doesn't animate
        requestAnimationFrame(() => {
          element.dataset.indicator = "ready"
        })
      }
    }
    place()
    // Fonts loading, the gap widening at md and the window resizing all move
    // the links, which sit at the nav's end
    const observer = new ResizeObserver(place)
    observer.observe(element)
    for (const link of element.querySelectorAll("a, [data-more]")) {
      observer.observe(link)
    }
    return () => observer.disconnect()
    // pathname isn't read, but the current link changes with it
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- see above
  }, [pathname])

  return nav
}

/**
 * The links there's no room for in the header, behind a "More" button. A
 * native popover of plain links, as site navigation is: they stay in the Tab
 * order, and Escape or a click outside closes it.
 */
function MoreMenu() {
  const id = useId()
  const menu = useRef<HTMLDivElement>(null)
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  // A link, or a shortcut like G then N, goes to a new page: close it then
  useEffect(() => {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover()
    // pathname isn't read, but it's when to close
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- see above
  }, [pathname])

  return (
    <>
      <button
        type="button"
        data-more
        popoverTarget={id}
        aria-label="More pages"
        className={cn(
          // A bigger target than the icon, without taking more room
          "relative rounded-sm text-muted-foreground transition-colors after:absolute after:-inset-2 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none",
          moreButton
        )}
      >
        <EllipsisIcon aria-hidden="true" className="size-4" />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        className="nav-more min-w-32 rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-md"
      >
        <ul className="flex flex-col">
          {navItems.map((item) =>
            "menu" in item ? (
              <li key={item.to} className={item.menu}>
                <Link
                  to={item.to}
                  className="flex rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-none data-[status=active]:font-medium data-[status=active]:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ) : null
          )}
        </ul>
      </div>
    </>
  )
}

export function SiteHeader() {
  const nav = useNavIndicator()
  return (
    // Sticks to the top; --header-height keeps section links clear of it
    <header className="site-header sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md print:hidden">
      <div className="mx-auto grid h-16 max-w-page grid-cols-[auto_1fr_auto] items-center gap-4 px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-mono text-sm font-medium"
        >
          <Logo />
          {/* Just the logo on small screens; the name still labels the link */}
          <span className="max-md:sr-only">
            ryck<span className="text-muted-foreground">.</span>
            <span className="text-primary">dev</span>
            <span aria-hidden="true" className="wordmark-cursor" />
          </span>
        </Link>
        <nav
          ref={nav}
          aria-label="Main"
          className="@container/nav relative flex items-center justify-end gap-4 text-sm md:gap-6"
        >
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground",
                "inline" in item && item.inline
              )}
            >
              {item.label}
              <span aria-hidden="true" className="nav-underline" />
            </Link>
          ))}
          <MoreMenu />
          <span aria-hidden="true" className="nav-indicator" />
        </nav>
        <div className="flex gap-1.5">
          <CommandMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
