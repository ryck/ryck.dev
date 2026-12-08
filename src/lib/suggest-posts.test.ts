import { describe, expect, it } from "vitest"
import { suggestPostsFrom } from "@/lib/suggest-posts"

const post = (
  slug: string,
  title: string,
  { summary = "", tags = [] as Array<string> } = {}
) => ({ slug, title, summary, tags })

const posts = [
  post("kindle-on-my-website", "Kindle on my website", {
    summary: "By way of KOReader and Hardcover.",
    tags: ["kindle", "ebooks"],
  }),
  post("plex-on-my-website", "Plex on my website", { tags: ["plex"] }),
  post("playstation-on-my-website", "PlayStation on my website", {
    tags: ["playstation", "psn"],
  }),
]

const slugs = (found: { posts: Array<{ slug: string }> }) =>
  found.posts.map(({ slug }) => slug)

describe("suggestPostsFrom", () => {
  it("matches a post by its summary, not only its slug and title", () => {
    const found = suggestPostsFrom("/blog/koreader-plugin", posts)
    expect(slugs(found)).toEqual(["kindle-on-my-website"])
    expect(found.words).toEqual(["koreader"])
  })

  it("matches a post by its tags", () => {
    const found = suggestPostsFrom("/psn-trophies", posts)
    expect(slugs(found)).toEqual(["playstation-on-my-website"])
    expect(found.words).toEqual(["psn"])
  })

  it("ranks the post sharing the most words first", () => {
    const found = suggestPostsFrom("/plex-on-my-website", posts)
    expect(slugs(found)[0]).toBe("plex-on-my-website")
    expect(found.words).toEqual(["plex", "website"])
  })

  it("leaves out the words no post matched", () => {
    expect(suggestPostsFrom("/kindle-zzqx", posts).words).toEqual(["kindle"])
  })
})
