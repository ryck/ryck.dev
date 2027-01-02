import { useEffect, useRef } from "react"

/**
 * Swipe sequences, for touch screens: TanStack Hotkeys listens to keys only,
 * so the Konami code's arrows are swiped instead (↑ ↑ ↓ ↓ ← → ← →, no B A),
 * as on jinlabs.dev. A swipe is named after the arrow key it stands for.
 */

export type Swipe = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight"

/** Shortest swipe, in CSS pixels, and longest, in ms: shorter or slower is a
 * tap, a scroll or a drag. */
const MIN_DISTANCE = 40
const MAX_DURATION = 700
/** How much more along its axis than across it a swipe must move. */
const STRAIGHT = 1.5
/** Longest pause between swipes before the sequence starts over, in ms. */
const TIMEOUT = 2500

/** The Konami code's arrows, swiped: a phone has no B or A. */
export const KONAMI_SWIPES = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
] as const satisfies readonly Swipe[]

/** The swipe a finger made, moving (dx, dy) in `ms`, or null if it wasn't
 * one. Screen y grows downwards, so a swipe up has a negative dy. */
export function swipeOf(dx: number, dy: number, ms: number): Swipe | null {
  if (ms > MAX_DURATION || Math.hypot(dx, dy) < MIN_DISTANCE) return null
  const ax = Math.abs(dx)
  const ay = Math.abs(dy)
  if (ay >= ax * STRAIGHT) return dy < 0 ? "ArrowUp" : "ArrowDown"
  if (ax >= ay * STRAIGHT) return dx < 0 ? "ArrowLeft" : "ArrowRight"
  return null
}

/**
 * How much of `sequence` has been swiped, after one more swipe: the longest
 * run of the latest swipes that starts it, so one swipe too many (a third
 * ↑) costs nothing. Reaching `sequence.length` means it is complete.
 */
export function sequenceStep(
  sequence: readonly string[],
  done: number,
  next: string
) {
  const latest = [...sequence.slice(0, done), next]
  for (let start = 0; start < latest.length; start++) {
    const tail = latest.slice(start)
    if (tail.every((swipe, i) => swipe === sequence[i])) return tail.length
  }
  return 0
}

/** Calls `onSequence` each time `sequence` is swiped on the page. */
export function useSwipeSequence(
  sequence: readonly Swipe[],
  onSequence: () => void
) {
  const callback = useRef(onSequence)
  useEffect(() => {
    callback.current = onSequence
  })

  useEffect(() => {
    let start: { x: number; y: number; at: number } | null = null
    let done = 0
    let last = 0
    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0]
      // One finger only: two are a pinch
      start =
        e.touches.length === 1
          ? { x: touch.clientX, y: touch.clientY, at: e.timeStamp }
          : null
    }
    const onEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0]
      if (!start || !touch) return
      const swipe = swipeOf(
        touch.clientX - start.x,
        touch.clientY - start.y,
        e.timeStamp - start.at
      )
      start = null
      if (!swipe) return
      if (e.timeStamp - last > TIMEOUT) done = 0
      last = e.timeStamp
      done = sequenceStep(sequence, done, swipe)
      if (done === sequence.length) {
        done = 0
        callback.current()
      }
    }
    window.addEventListener("touchstart", onStart, { passive: true })
    window.addEventListener("touchend", onEnd, { passive: true })
    return () => {
      window.removeEventListener("touchstart", onStart)
      window.removeEventListener("touchend", onEnd)
    }
  }, [sequence])
}
