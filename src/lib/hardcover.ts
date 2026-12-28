import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { shareFor } from "@/lib/cache"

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

// Authors only: translators and illustrators are contributors too, sometimes
// listed first
const AUTHORS = `{ _or: [{ contribution: { _is_null: true } }, { contribution: { _eq: "Author" } }] }`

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
    contributions(limit: 1, where: ${AUTHORS}) { author { name } }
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

/** Asks Hardcover's API, or null without a token or an answer. */
async function hardcover<T>(graphql: string): Promise<T | null> {
  const token = process.env.HARDCOVER_API_TOKEN
  if (!token) {
    console.warn("Hardcover: missing HARDCOVER_API_TOKEN")
    return null
  }
  const response = await fetch("https://api.hardcover.app/v1/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // The token page shows it with "Bearer " in front; accept either
      Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
    },
    body: JSON.stringify({ query: graphql }),
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) return null
  const { data } = (await response.json()) as { data?: T }
  return data ?? null
}

/**
 * The book being read on Hardcover, where KOReader sends the page reached, or
 * else the last one finished, or null when Hardcover can't be reached.
 */
export const fetchReading = createServerOnlyFn(
  async (): Promise<Reading | null> => {
    try {
      const data = await hardcover<{
        me: Array<{ reading: Array<UserBook>; read: Array<UserBook> }>
      }>(query)
      const me = data?.me[0]
      if (me?.reading[0]) return toReading(me.reading[0], false)
      if (me?.read[0]) return toReading(me.read[0], true)
      return null
    } catch {
      return null
    }
  }
)

/** fetchReading, for the page; /api/me calls it directly. */
export const getReading = createServerFn({ method: "GET" }).handler(
  // Pages turn slowly; a minute's caching keeps well inside Hardcover's rate
  // limit
  shareFor(60, () => fetchReading())
)

/** A label and how many. */
export type BookTally = { label: string; count: number }

/** A book as the top 10s show it. */
export type ShelfBook = {
  key: string
  title: string
  author: string
  cover: string | null
  url: string
  pages: number | null
  year: number | null
  /** When it was last finished, YYYY-MM-DD; null without a date */
  finishedAt: string | null
}

/** Everything Hardcover knows about what I've read. */
export type BookStats = {
  read: number
  /** Every finished read, rereads included */
  reads: number
  rereads: number
  pages: number
  authors: number
  series: number
  wantToRead: number
  /** The year of the first dated read */
  since: number | null
  averagePages: number
  longest: ShelfBook | null
  oldest: ShelfBook | null
  /** This year's goal, and how many books finished towards it */
  goal: { year: number; target: number; done: number } | null
  /** Finished reads each year, from the first to now */
  years: Array<BookTally>
  /** Books by the decade they came out */
  decades: Array<BookTally>
  /** Books by pages, in buckets */
  lengths: Array<BookTally>
  /** Each book's top three genres, as readers tag them */
  genres: Array<BookTally>
  moods: Array<BookTally>
  topAuthors: Array<BookTally>
  topSeries: Array<BookTally>
  /** Star ratings given, 1 to 5; empty until something's rated */
  ratings: Array<BookTally>
  recent: Array<ShelfBook>
  longestBooks: Array<ShelfBook>
}

// Hardcover's other statuses
const WANT_TO_READ = 1
const TOP = 10
// Books by pages, each from its number to the next
const LENGTHS = [0, 200, 400, 600, 800]
// A book's top tags of each kind that count
const TAGS_PER_BOOK = 3

type ShelfEntry = {
  status_id: number
  rating: number | null
  book: {
    id: number
    title: string
    slug: string
    pages: number | null
    release_year: number | null
    image: { url: string } | null
    cached_tags: Record<string, Array<{ tag: string; count: number }>> | null
    contributions: Array<{ author: { name: string } }>
    book_series: Array<{ series: { name: string } }>
  }
  edition: { pages: number | null; image: { url: string } | null } | null
  user_book_reads: Array<{ finished_at: string | null }>
}

const shelfQuery = `{
  me {
    goals { goal metric start_date }
    user_books(limit: 2000) {
      status_id
      rating
      book {
        id
        title
        slug
        pages
        release_year
        image { url }
        cached_tags
        contributions(limit: 1, where: ${AUTHORS}) { author { name } }
        book_series(limit: 1) { series { name } }
      }
      edition { pages image { url } }
      user_book_reads { finished_at }
    }
  }
}`

/** Counts by label, most first, or in the order of `labels`. */
function tallyBooks(values: Array<string>, labels?: Array<string>) {
  const counts = new Map<string, number>(labels?.map((label) => [label, 0]))
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  const rows = [...counts].map(([label, count]) => ({ label, count }))
  return labels
    ? rows
    : rows
        .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .slice(0, TOP)
}

/** Its top tags of one kind, most tagged first. */
const topTags = (entry: ShelfEntry, kind: string) =>
  (entry.book.cached_tags?.[kind] ?? [])
    .toSorted((a, b) => b.count - a.count)
    .slice(0, TAGS_PER_BOOK)
    // Moods come in either case, like "tense" and "Tense"
    .map(({ tag }) => tag.charAt(0).toUpperCase() + tag.slice(1))

const pagesOf = (entry: ShelfEntry) =>
  entry.edition?.pages ?? entry.book.pages ?? null

const lastFinished = (entry: ShelfEntry) =>
  entry.user_book_reads
    .map(({ finished_at }) => finished_at)
    .filter((date): date is string => Boolean(date))
    .toSorted()
    .at(-1) ?? null

function toShelfBook(entry: ShelfEntry): ShelfBook {
  return {
    key: String(entry.book.id),
    title: entry.book.title,
    author: entry.book.contributions[0]?.author.name ?? "",
    cover: entry.edition?.image?.url ?? entry.book.image?.url ?? null,
    url: `https://hardcover.app/books/${entry.book.slug}`,
    pages: pagesOf(entry),
    year: entry.book.release_year,
    finishedAt: lastFinished(entry),
  }
}

/** My whole shelf on Hardcover, counted up, or null when it can't be reached. */
export const fetchBookStats = createServerOnlyFn(
  async (): Promise<BookStats | null> => {
    try {
      const data = await hardcover<{
        me: Array<{
          goals: Array<{ goal: number; metric: string; start_date: string }>
          user_books: Array<ShelfEntry>
        }>
      }>(shelfQuery)
      const me = data?.me[0]
      if (!me) return null

      const shelf = me.user_books
      const read = shelf.filter(({ status_id }) => status_id === READ)
      const finishes = read.flatMap(({ user_book_reads }) =>
        user_book_reads
          .map(({ finished_at }) => finished_at)
          .filter((date): date is string => Boolean(date))
      )
      // A book counts once even if it was never dated, and once per dated read
      const readCount = read.reduce(
        (sum, entry) =>
          sum +
          Math.max(
            1,
            entry.user_book_reads.filter(({ finished_at }) => finished_at)
              .length
          ),
        0
      )
      const pages = read.reduce(
        (sum, entry) =>
          sum +
          (pagesOf(entry) ?? 0) *
            Math.max(
              1,
              entry.user_book_reads.filter(({ finished_at }) => finished_at)
                .length
            ),
        0
      )
      const withPages = read.filter((entry) => pagesOf(entry))
      const withYear = read.filter(({ book }) => book.release_year)

      const thisYear = new Date().getFullYear()
      const yearNumbers = finishes.map((date) => Number(date.slice(0, 4)))
      const first = yearNumbers.length ? Math.min(...yearNumbers) : thisYear
      const goal = me.goals.find(
        ({ metric, start_date }) =>
          metric === "book" && start_date.startsWith(String(thisYear))
      )

      const lengthLabels = LENGTHS.map((start, index) =>
        LENGTHS[index + 1] ? `${start}–${LENGTHS[index + 1]}` : `${start}+`
      )
      const byPages = withPages.toSorted(
        (a, b) => (pagesOf(b) ?? 0) - (pagesOf(a) ?? 0)
      )
      const byRelease = withYear.toSorted(
        (a, b) => a.book.release_year! - b.book.release_year!
      )

      return {
        read: read.length,
        reads: readCount,
        rereads: readCount - read.length,
        pages,
        authors: new Set(
          read.flatMap(({ book }) =>
            book.contributions.map(({ author }) => author.name)
          )
        ).size,
        series: new Set(
          read.flatMap(({ book }) =>
            book.book_series.map(({ series }) => series.name)
          )
        ).size,
        wantToRead: shelf.filter(({ status_id }) => status_id === WANT_TO_READ)
          .length,
        since: yearNumbers.length ? first : null,
        averagePages: withPages.length
          ? Math.round(
              withPages.reduce((sum, entry) => sum + pagesOf(entry)!, 0) /
                withPages.length
            )
          : 0,
        longest: byPages[0] ? toShelfBook(byPages[0]) : null,
        oldest: byRelease[0] ? toShelfBook(byRelease[0]) : null,
        goal: goal
          ? {
              year: thisYear,
              target: goal.goal,
              done: yearNumbers.filter((year) => year === thisYear).length,
            }
          : null,
        years: tallyBooks(
          yearNumbers.map(String),
          Array.from({ length: thisYear - first + 1 }, (_, index) =>
            String(first + index)
          )
        ),
        decades: tallyBooks(
          withYear.map(
            ({ book }) => `${Math.floor(book.release_year! / 10) * 10}s`
          )
        ).toSorted((a, b) => a.label.localeCompare(b.label)),
        lengths: tallyBooks(
          withPages.map(
            (entry) =>
              lengthLabels[
                LENGTHS.findLastIndex((start) => pagesOf(entry)! >= start)
              ]
          ),
          lengthLabels
        ),
        genres: tallyBooks(read.flatMap((entry) => topTags(entry, "Genre"))),
        moods: tallyBooks(read.flatMap((entry) => topTags(entry, "Mood"))),
        topAuthors: tallyBooks(
          read.flatMap(({ book }) =>
            book.contributions.map(({ author }) => author.name)
          )
        ),
        topSeries: tallyBooks(
          read.flatMap(({ book }) =>
            book.book_series.map(({ series }) => series.name)
          )
        ).filter(({ count }) => count > 1),
        ratings: read.some(({ rating }) => rating)
          ? tallyBooks(
              read
                .filter(({ rating }) => rating)
                .map(({ rating }) => `${Math.round(rating!)}★`),
              ["1★", "2★", "3★", "4★", "5★"]
            )
          : [],
        recent: read
          .filter((entry) => lastFinished(entry))
          .toSorted((a, b) =>
            (lastFinished(b) ?? "").localeCompare(lastFinished(a) ?? "")
          )
          .slice(0, TOP)
          .map(toShelfBook),
        longestBooks: byPages.slice(0, TOP).map(toShelfBook),
      }
    } catch (error) {
      console.error("Hardcover: couldn't read the shelf", error)
      return null
    }
  }
)

/** fetchBookStats, for the page; /api/me calls it directly. */
export const getBookStats = createServerFn({ method: "GET" }).handler(
  shareFor(3600, () => fetchBookStats())
)
