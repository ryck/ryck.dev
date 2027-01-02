import { describe, expect, it } from "vitest"
import { KONAMI_SWIPES, sequenceStep, swipeOf } from "@/lib/swipes"

const swipe = (moves: readonly string[], done = 0) =>
  moves.reduce((n, move) => sequenceStep(KONAMI_SWIPES, n, move), done)

describe("swipeOf", () => {
  it("names a quick, straight swipe after its arrow", () => {
    expect(swipeOf(0, -120, 200)).toBe("ArrowUp")
    expect(swipeOf(5, 90, 200)).toBe("ArrowDown")
    expect(swipeOf(-80, 10, 200)).toBe("ArrowLeft")
    expect(swipeOf(80, -10, 200)).toBe("ArrowRight")
  })

  it("ignores taps, slow drags and diagonals", () => {
    expect(swipeOf(3, 4, 100)).toBeNull()
    expect(swipeOf(0, -120, 1500)).toBeNull()
    expect(swipeOf(80, 80, 200)).toBeNull()
  })
})

describe("sequenceStep", () => {
  it("completes on the whole sequence", () => {
    expect(swipe(KONAMI_SWIPES)).toBe(KONAMI_SWIPES.length)
  })

  it("forgives one swipe too many, and starts over on a wrong one", () => {
    expect(swipe(["ArrowUp", "ArrowUp", "ArrowUp"])).toBe(2)
    expect(swipe(["ArrowUp", ...KONAMI_SWIPES])).toBe(KONAMI_SWIPES.length)
    expect(swipe(["ArrowUp", "ArrowLeft"])).toBe(0)
  })
})
