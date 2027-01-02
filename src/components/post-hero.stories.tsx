import type { Meta, StoryObj } from "@storybook/tanstack-react"
import { mobile } from "../../.storybook/scenarios"
import { PostHero } from "@/components/post-hero"
import { getPost } from "@/lib/posts"

// Each post's hero under its title, as in its header: posts with an icon from
// a specific tag, and an old one with only categories

const SLUGS = [
  "my-car-on-my-website",
  "flighty-stats-on-my-website",
  "spotify-on-my-website",
  "unifi-usg-sky",
]

const meta = {
  title: "Components/Post hero",
  parameters: { layout: "padded" },
  render: () => (
    <div className="mx-auto flex max-w-page flex-col gap-10">
      {SLUGS.map((slug) => {
        const post = getPost(slug)
        if (!post) throw new Error(`No post ${slug}`)
        return (
          <section key={slug} className="flex flex-col gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">
              {post.title}
            </h2>
            <PostHero post={post} />
          </section>
        )
      })}
    </div>
  ),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Posts: Story = {}

export const Mobile: Story = { ...mobile }
