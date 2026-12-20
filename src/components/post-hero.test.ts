import { describe, expect, it } from "vitest"
import { edge, fit, heroTiles } from "@/components/post-hero"

describe("heroTiles", () => {
  it("draws the same picture for the same title", () => {
    expect(heroTiles("Stats about this site")).toEqual(
      heroTiles("Stats about this site")
    )
  })

  it("draws a different one for a different title", () => {
    expect(heroTiles("Stats about this site")).not.toEqual(
      heroTiles("Stats about this sites")
    )
  })

  it("fills the row, even for a title with no letters", () => {
    for (const title of ["Apple Health on my website", "…", ""]) {
      const tiles = heroTiles(title)
      expect(tiles).toHaveLength(10)
      expect(new Set(tiles.map(({ x, y }) => `${x},${y}`)).size).toBe(10)
    }
  })

  it("uses only white, black and the accent", () => {
    const colours = new Set(
      heroTiles("Apple Health on my website").flatMap(
        ({ fill, background }) => [fill, background]
      )
    )
    expect([...colours].toSorted()).toEqual(["#000", "#fff", "var(--primary)"])
  })

  it("gives every tile a shape, and no shape more than three times", () => {
    for (const title of ["Stats about this site", "8 bit tie", "Barça"]) {
      const tiles = heroTiles(title)
      expect(tiles.every(({ kind }) => kind)).toBe(true)
      for (const { kind } of tiles) {
        expect(
          tiles.filter((tile) => tile.kind === kind).length
        ).toBeLessThanOrEqual(3)
      }
    }
  })

  it("never draws a shape the colour of its own tile", () => {
    for (const tile of heroTiles("8 bit tie")) {
      expect(tile.fill).not.toBe(tile.background)
    }
  })
})

const tile = (
  kind: "half" | "quarter" | "stripes" | "circle",
  rotate: number,
  fill = "#000",
  background = "#fff"
) => ({ x: 0, y: 0, rotate, background, kind, fill })

describe("edges", () => {
  it("turns a shape's edges with it", () => {
    // A quarter circle fills the top and left; a quarter turn moves it to the
    // top and right
    expect(edge(tile("quarter", 0), 3).pattern).toBe("solid")
    expect(edge(tile("quarter", 0), 1).shape).toBe(false)
    expect(edge(tile("quarter", 90), 1).shape).toBe(true)
    // The semicircle's flat side is at the bottom; three quarters round, right
    expect(edge(tile("half", 270), 1).pattern).toBe("half")
  })

  it("joins two semicircles into a circle", () => {
    expect(fit(tile("half", 270), tile("half", 90))).toBe(3)
    expect(fit(tile("half", 270), tile("half", 90, "var(--primary)"))).toBe(0)
  })

  it("doesn't count two plain backgrounds side by side", () => {
    expect(fit(tile("circle", 0), tile("circle", 0))).toBe(0)
  })

  it("joins a fair share of tiles up", () => {
    const titles = [
      "Stats about this site",
      "Apple Health on my website",
      "8 bit tie",
      "Flighty stats on my website",
      "Colophon v2026",
      "Barça",
    ]
    const joins = titles.map((title) => {
      const tiles = heroTiles(title)
      return tiles.slice(1).filter((t, i) => fit(tiles[i], t) > 0).length
    })
    // Of the nine places two tiles meet, on average
    expect(
      joins.reduce((sum, n) => sum + n, 0) / titles.length
    ).toBeGreaterThanOrEqual(2)
  })
})
