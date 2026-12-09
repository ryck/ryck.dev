import { useEffect, useRef } from "react"
import { Flag } from "@/components/flags/flag"
import { Badge } from "@/components/ui/badge"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import type { FlightStats } from "@/lib/flights"
import { getReducedMotion } from "@/lib/motion"

const visits = (count: number) => (count === 1 ? "visit" : "visits")

// Pixels a millisecond: a slow drift, easy to read
const TICKER_SPEED = 0.03

/**
 * The countries drifting past below the map, most visited first. It's a real
 * scroller, so a trackpad, Shift and the wheel, touch or the keyboard move it
 * too, motion or not. A second copy follows the first, and jumping back by one
 * copy's width loops it without a gap. It pauses while the pointer's over it,
 * and stands still for reduced motion. The edges fade only when there's more
 * that way.
 */
export function CountryTicker({
  countries,
}: {
  countries: FlightStats["countryVisits"]
}) {
  const ref = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const scroller = ref.current
    if (!scroller) return
    // From <html>, as the hook says "full" while the page hydrates
    const loops = !reducedMotion && !getReducedMotion()
    // One copy's width, which is where the second copy starts
    const copyWidth = () => scroller.scrollWidth / 2

    const onScroll = () => {
      // Kept between 1 and one copy past it, so either way has room to go
      if (loops) {
        if (scroller.scrollLeft >= copyWidth() + 1)
          scroller.scrollLeft -= copyWidth()
        else if (scroller.scrollLeft < 1) scroller.scrollLeft += copyWidth()
      }
      const end = scroller.scrollWidth - scroller.clientWidth - 1
      scroller.toggleAttribute("data-more-start", scroller.scrollLeft > 1)
      scroller.toggleAttribute("data-more-end", scroller.scrollLeft < end)
    }
    onScroll()
    scroller.addEventListener("scroll", onScroll, { passive: true })
    const resizes = new ResizeObserver(onScroll)
    resizes.observe(scroller)
    const stopListening = () => {
      scroller.removeEventListener("scroll", onScroll)
      resizes.disconnect()
    }
    if (!loops) return stopListening

    // scrollLeft may round to whole pixels, so the position is kept here
    let position = scroller.scrollLeft
    let hovered = false
    let last: number | undefined
    let frame = 0
    const tick = (now: number) => {
      // Carries on from wherever a hand or a wrap moved it
      const moved = Math.abs(scroller.scrollLeft - position) > 2
      if (hovered || last === undefined || moved) position = scroller.scrollLeft
      else {
        position += (now - last) * TICKER_SPEED
        if (position >= copyWidth() + 1) position -= copyWidth()
        scroller.scrollLeft = position
      }
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const pause = () => (hovered = true)
    const resume = () => (hovered = false)
    scroller.addEventListener("pointerenter", pause)
    scroller.addEventListener("pointerleave", resume)
    return () => {
      cancelAnimationFrame(frame)
      scroller.removeEventListener("pointerenter", pause)
      scroller.removeEventListener("pointerleave", resume)
      stopListening()
    }
  }, [reducedMotion])

  const list = (copy: boolean) => (
    <ul
      aria-hidden={copy || undefined}
      // Wider than the strip, or the loop shows a gap and can't wrap
      className="flex shrink-0 justify-between gap-6 px-3 motion-safe:min-w-[calc(100cqw+2rem)] motion-reduce:data-copy:hidden"
      data-copy={copy || undefined}
    >
      {countries.map(({ code, name, count }) => (
        <li key={code} className="flex items-center gap-2 whitespace-nowrap">
          <Flag
            code={code}
            width={16}
            decorative
            // Clipped sideways, which lazy loading would treat as unseen
            loading="eager"
            className="h-3 w-4 rounded-[2px] ring-1 ring-foreground/10"
          />
          {name}
          <Badge variant="secondary" className="tabular-nums">
            {count}
            <span className="sr-only"> {visits(count)}</span>
          </Badge>
        </li>
      ))}
    </ul>
  )

  return (
    <section
      ref={ref}
      aria-label="Countries I've visited"
      // A scroller has to be reachable from the keyboard, and Safari
      // doesn't focus one by itself
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      // Relative, so it clips the badges' sr-only text too, or Safari
      // counts it in the page's width and zooms out on phones
      className="@container relative flex [scrollbar-width:none] overflow-x-auto overscroll-x-contain border-t [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-start),#000_calc(100%-var(--fade-end)),transparent)] py-2 text-sm [--fade-end:0px] [--fade-start:0px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-more-end:[--fade-end:3rem] data-more-start:[--fade-start:3rem]"
    >
      {list(false)}
      {list(true)}
    </section>
  )
}
