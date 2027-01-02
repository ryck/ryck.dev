import { describe, expect, it } from "vitest"
import { postIcon, postIcons } from "@/lib/post-icon"

const post = (overrides: Partial<Parameters<typeof postIcon>[0]> = {}) => ({
  tags: [],
  categories: [],
  ...overrides,
})

describe("postIcon", () => {
  it("uses the frontmatter icon first", () => {
    const { name, icon } = postIcon(post({ icon: "car", tags: ["flighty"] }))
    expect(name).toBe("car")
    expect(icon).toBe(postIcons.car)
  })

  it("ignores a frontmatter icon it doesn't know", () => {
    expect(
      postIcon(post({ icon: "not-an-icon", tags: ["flighty"] })).name
    ).toBe("plane")
  })

  it("then the first tag with an icon, then a category", () => {
    expect(postIcon(post({ tags: ["sqlite", "flighty"] })).name).toBe("plane")
    expect(postIcon(post({ categories: ["Apple"] })).name).toBe("laptop")
  })

  it("prefers a specific topic to a broad one like web", () => {
    expect(postIcon(post({ tags: ["web", "openobd"] })).name).toBe("car")
    expect(postIcon(post({ tags: ["web", "sqlite"] })).name).toBe("globe")
  })

  it("uses broad topics' icons only when there are no specific ones", () => {
    const { related } = postIcon(
      post({ icon: "braces", tags: ["web", "api", "json"] })
    )
    expect(related).toEqual([postIcons.globe])
  })

  it("falls back to a newspaper", () => {
    expect(postIcon(post({ tags: ["nothing"] })).name).toBe("newspaper")
  })

  it("lists up to four other icons, once each, without the main one or broad ones", () => {
    const { related } = postIcon(
      post({
        tags: ["web", "flighty", "api", "sqlite", "json", "spotify", "kindle"],
        categories: ["Internet", "Personal"],
      })
    )
    // Plane is the main one, and web and Internet's globe is left out
    expect(related).toEqual([
      postIcons.braces,
      postIcons["audio-lines"],
      postIcons["book-open"],
    ])
  })
})
