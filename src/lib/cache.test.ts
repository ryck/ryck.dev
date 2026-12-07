import { beforeEach, describe, expect, it, vi } from "vitest"
import { setResponseHeader } from "@tanstack/react-start/server"
import { shareFor } from "@/lib/cache"

vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }))

describe("shareFor", () => {
  beforeEach(() => {
    vi.mocked(setResponseHeader).mockClear()
  })

  it("lets the CDN share an answer", async () => {
    const answer = await shareFor(15, async () => "track")()
    expect(answer).toBe("track")
    expect(setResponseHeader).toHaveBeenCalledWith(
      "Cache-Control",
      "public, s-maxage=15, stale-while-revalidate=15"
    )
  })

  it("never keeps a failure, so the next check asks again", async () => {
    const answer = await shareFor(60, async () => null)()
    expect(answer).toBeNull()
    expect(setResponseHeader).toHaveBeenCalledWith("Cache-Control", "no-store")
  })
})
