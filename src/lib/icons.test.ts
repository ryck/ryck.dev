import { describe, expect, it } from "vitest"
import {
  allIcons,
  animatedIcons,
  customizeSvg,
  iconCategories,
  lucideIcons,
  searchIcons,
} from "@/lib/icons"

const byName = (name: string) => {
  const icon = lucideIcons.find((candidate) => candidate.name === name)
  if (!icon) throw new Error(`No icon ${name}`)
  return icon
}

const names = (query: string) =>
  searchIcons(lucideIcons, query).map(({ name }) => name)

describe("icons", () => {
  it("reads every icon's metadata", () => {
    for (const icon of lucideIcons) {
      expect(icon.tags.length, icon.name).toBeGreaterThan(0)
      expect(icon.categories.length, icon.name).toBeGreaterThan(0)
    }
    // Lucide's "$extends:" is resolved in the files, never shown
    const words = lucideIcons.flatMap(({ tags, categories }) => [
      ...tags,
      ...categories,
    ])
    expect(words.filter((word) => word.includes("$"))).toEqual([])
  })

  it("knows which icons are in Lucide, and which are in review", () => {
    expect(byName("tombstone").lucide).toEqual({
      state: "released",
      pr: 4929,
      lab: undefined,
    })
    expect(byName("daffodil").lucide?.lab).toBe(true)
    expect(byName("moon-full").lucide).toEqual({ state: "review", pr: 5443 })
    expect(byName("clown").lucide).toBeUndefined()
    expect(animatedIcons.every(({ lucide }) => !lucide)).toBe(true)
  })

  it("keeps names unique across both sets", () => {
    const keys = allIcons.map(({ set, name }) => `${set}/${name}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it("counts categories, most first", () => {
    const [first] = iconCategories(lucideIcons)
    expect(first).toEqual({ name: "weather", count: 12 })
  })
})

describe("searchIcons", () => {
  it("puts name matches before tag matches", () => {
    const results = names("moon")
    expect(results.slice(0, 8).every((name) => name.startsWith("moon-"))).toBe(
      true
    )
  })

  it("finds a name however it's written", () => {
    expect(names("moon full")[0]).toBe("moon-full")
    expect(names("moonfull")[0]).toBe("moon-full")
    expect(names("Moon-Full")[0]).toBe("moon-full")
  })

  it("finds icons by their tags and categories", () => {
    expect(names("celsius")).toEqual(
      expect.arrayContaining(["thermometer-full", "thermometer-low"])
    )
    expect(names("piggy")).toContain("money-box")
    expect(names("gaming")).toContain("tombstone")
  })

  it("needs every word to match", () => {
    expect(names("moon full")).toEqual(["moon-full"])
    expect(names("thermometer zebra")).toEqual([])
  })

  it("lists everything, in name order, without a search", () => {
    expect(names("  ")).toEqual(lucideIcons.map(({ name }) => name))
  })
})

describe("customizeSvg", () => {
  const settings = { strokeWidth: 1.5, size: 32, color: "#ff0000" }

  it("writes the size, stroke and colour into a Lucide icon", () => {
    const svg = customizeSvg(byName("moon-full"), settings)
    const root = svg.slice(0, svg.indexOf(">"))
    expect(root).toContain('width="32"')
    expect(root).toContain('height="32"')
    expect(root).toContain('stroke-width="1.5"')
    expect(root).toContain('stroke="#ff0000"')
    // Only the root changes
    expect(svg.slice(svg.indexOf(">"))).toBe(
      byName("moon-full").svg.slice(byName("moon-full").svg.indexOf(">"))
    )
  })

  it("keeps currentColor without a colour", () => {
    const svg = customizeSvg(byName("tombstone"), { strokeWidth: 2, size: 24 })
    expect(svg).toContain('stroke="currentColor"')
  })

  it("only resizes animated icons, which keep their own colours", () => {
    const [icon] = animatedIcons
    const svg = customizeSvg(icon, settings)
    expect(svg).not.toContain("#ff0000")
    expect(svg.slice(0, svg.indexOf(">"))).toContain('width="32"')
  })
})
