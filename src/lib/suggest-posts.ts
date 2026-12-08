// Words in an old or mistyped URL that say nothing about which post it meant
const ignoredWords = new Set(
  "blog www html htm php index category categories tag tags page post posts the and for with".split(
    " "
  )
)

/** Lowercase words without accents, minus numbers and filler. */
function words(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(
      (word) =>
        word.length >= 3 && !/^\d+$/.test(word) && !ignoredWords.has(word)
    )
}

/**
 * Posts sharing the most words with a URL path, by their slug, title, summary
 * and tags, best match first, and the path's words that they matched on, in
 * the path's order.
 */
export function suggestPostsFrom<
  T extends {
    slug: string
    title: string
    summary?: string
    tags: Array<string>
  },
>(path: string, posts: Array<T>, limit = 3) {
  let decoded = path
  try {
    decoded = decodeURIComponent(path)
  } catch {
    // Malformed escapes; the raw path still has words in it
  }
  const wanted = new Set(words(decoded))

  const suggestions = posts
    .map((post) => {
      // What the post is about, not just what it's called: a URL with
      // "koreader" in it finds the Kindle post by its summary
      const matched = new Set(
        [
          ...words(post.slug),
          ...words(post.title),
          ...words(post.summary ?? ""),
          ...post.tags.flatMap(words),
        ].filter((word) => wanted.has(word))
      )
      return { post, matched }
    })
    .filter(({ matched }) => matched.size > 0)
    // Stable sort, so equal scores stay newest first
    .toSorted((a, b) => b.matched.size - a.matched.size)
    .slice(0, limit)

  const matched = new Set(
    suggestions.flatMap((suggestion) => [...suggestion.matched])
  )
  return {
    posts: suggestions.map(({ post }) => post),
    words: [...wanted].filter((word) => matched.has(word)),
  }
}
