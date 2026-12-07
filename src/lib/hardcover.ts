import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

export type Reading = {
  title: string
  author: string
  /** The series and where the book is in it, like "Jack Reacher #1". */
  series: string | null
  cover: string | null
  url: string
  /** The page reached and the book's length, null when unknown. */
  page: number | null
  pages: number | null
  /** How far in, from 0 to 1. */
  progress: number
  /** When KOReader last sent a page; null once finished. */
  readAt: string | null
  /** When it was finished, YYYY-MM-DD; null while still being read. */
  finishedAt: string | null
}

// Hardcover's reading statuses
const READING = 2
const READ = 3

type UserBook = {
  /** Moves on each page KOReader sends, as well as status changes. */
  updated_at: string
  last_read_date: string | null
  book: {
    title: string
    slug: string
    pages: number | null
    image: { url: string } | null
    contributions: Array<{ author: { name: string } }>
    book_series: Array<{ details: string | null; series: { name: string } }>
  }
  edition: { pages: number | null; image: { url: string } | null } | null
  user_book_reads: Array<{
    progress: number | null
    progress_pages: number | null
    finished_at: string | null
  }>
}

const fields = `
  updated_at
  last_read_date
  book {
    title
    slug
    pages
    image { url }
    contributions(limit: 1) { author { name } }
    book_series(limit: 1) { details series { name } }
  }
  edition { pages image { url } }
  user_book_reads(order_by: { id: desc }, limit: 1) {
    progress
    progress_pages
    finished_at
  }
`

// The book being read, and the last one finished in case there's none
const query = `{
  me {
    reading: user_books(
      where: { status_id: { _eq: ${READING} } }
      order_by: { updated_at: desc }
      limit: 1
    ) { ${fields} }
    read: user_books(
      where: { status_id: { _eq: ${READ} } }
      order_by: { last_read_date: desc_nulls_last }
      limit: 1
    ) { ${fields} }
  }
}`

function toReading(userBook: UserBook, finished: boolean): Reading {
  const { book, edition } = userBook
  const read = userBook.user_book_reads[0]
  // Hardcover lists the main series first, before reading-order lists
  // people make, like "Jack Reacher Chronological Order"
  const series = book.book_series[0]
  return {
    title: book.title,
    author: book.contributions[0]?.author.name ?? "",
    // Its place is text, as some are like "1.5" or "0.5"
    series: series
      ? [series.series.name, series.details && `#${series.details}`]
          .filter(Boolean)
          .join(" ")
      : null,
    cover: edition?.image?.url ?? book.image?.url ?? null,
    url: `https://hardcover.app/books/${book.slug}`,
    page: read?.progress_pages ?? null,
    // The edition is the one KOReader linked, so its pages match the progress
    pages: edition?.pages ?? book.pages,
    progress: finished ? 1 : Math.min((read?.progress ?? 0) / 100, 1),
    readAt: finished ? null : userBook.updated_at,
    finishedAt: finished
      ? (read?.finished_at ?? userBook.last_read_date)
      : null,
  }
}

/**
 * The book being read on Hardcover, where KOReader sends the page reached, or
 * else the last one finished, or null when Hardcover can't be reached.
 */
export const getReading = createServerFn({ method: "GET" }).handler(
  async (): Promise<Reading | null> => {
    // Pages turn slowly; a minute's caching keeps well inside Hardcover's
    // rate limit
    setResponseHeader(
      "Cache-Control",
      "public, s-maxage=60, stale-while-revalidate=60"
    )

    const token = process.env.HARDCOVER_API_TOKEN
    if (!token) {
      console.warn("Hardcover: missing HARDCOVER_API_TOKEN")
      return null
    }
    try {
      const response = await fetch("https://api.hardcover.app/v1/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // The token page shows it with "Bearer " in front; accept either
          Authorization: token.startsWith("Bearer ")
            ? token
            : `Bearer ${token}`,
        },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(5000),
      })
      if (!response.ok) return null
      const { data } = (await response.json()) as {
        data?: {
          me: Array<{ reading: Array<UserBook>; read: Array<UserBook> }>
        }
      }
      const me = data?.me[0]
      if (me?.reading[0]) return toReading(me.reading[0], false)
      if (me?.read[0]) return toReading(me.read[0], true)
      return null
    } catch {
      return null
    }
  }
)
