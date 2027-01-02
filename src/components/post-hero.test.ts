import { describe, expect, it } from "vitest"
import { heroCells } from "@/components/post-hero"
import { postIcons } from "@/lib/post-icon"

const post = {
  slug: "my-car-on-my-website",
  tags: ["web", "openobd", "api"],
  categories: ["Internet"],
}

describe("heroCells", () => {
  const cells = heroCells(post)

  it("is the same every time for the same post", () => {
    expect(heroCells(post)).toEqual(cells)
  })

  it("has one lit cell: the post's own icon, at the usual size, right of 40%", () => {
    const lit = cells.flatMap((cell, i) => (cell.lit ? [{ ...cell, i }] : []))
    expect(lit).toHaveLength(1)
    expect(lit[0].Icon).toBe(postIcons.car)
    expect(lit[0].scale).toBe(1)
    expect(lit[0].i % 16).toBeGreaterThanOrEqual(6)
  })

  it("mixes in one cell in ten from the other topics, never the globe", () => {
    const mixed = cells.filter(({ Icon }) => Icon !== postIcons.car)
    expect(mixed).toHaveLength(6)
    expect(mixed.every(({ Icon }) => Icon === postIcons.braces)).toBe(true)
  })

  it("mixes nothing in when there are no other topics", () => {
    const alone = heroCells({ slug: "x", tags: ["openobd"], categories: [] })
    expect(alone.every(({ Icon }) => Icon === postIcons.car)).toBe(true)
  })
})
