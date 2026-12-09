import { createFileRoute } from "@tanstack/react-router"
import {
  BookOpenTextIcon,
  BookmarkIcon,
  CalendarIcon,
  CalendarRangeIcon,
  FeatherIcon,
  FileTextIcon,
  HistoryIcon,
  LibraryIcon,
  RepeatIcon,
  RulerIcon,
  SmileIcon,
  StarIcon,
  TagIcon,
  TargetIcon,
  UsersIcon,
} from "lucide-react"
import { useMemo } from "react"
import { ColumnChart, RowChart } from "@/components/bar-charts"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import { MeterList, Stat, TopList } from "@/components/stat-cards"
import { TerminalSection, slug } from "@/components/terminal"
import { Unavailable } from "@/components/unavailable"
import { Badge } from "@/components/ui/badge"
import { site } from "@/content/site"
import { getBookStats } from "@/lib/hardcover"
import type { BookStats, BookTally, ShelfBook } from "@/lib/hardcover"
import { shareMeta } from "@/lib/og"

const description =
  "Every book I've read, from Hardcover: books and pages each year, authors, series, genres, moods, and the longest and oldest."

export const Route = createFileRoute("/stats/books")({
  loader: async () => ({ stats: await getBookStats() }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Books",
        description,
        meta: "ryck.dev/stats/books",
        path: "/stats/books",
      }),
      { title: `Books - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Books,
})

const grouped = new Intl.NumberFormat("en-GB")

const toRows = (tallies: Array<BookTally>) =>
  tallies.map(({ label, count }) => ({ label, value: count }))

/** A book as the top 10s show it, with `detail` after its author. */
function bookItem(book: ShelfBook, detail?: string) {
  return {
    key: book.key,
    title: book.title,
    description: [book.author, detail].filter(Boolean).join(" · "),
    url: book.url,
    image: book.cover,
  }
}

function Overview({ stats }: { stats: BookStats }) {
  const { goal, longest, oldest } = stats
  return (
    <TerminalSection
      label="Overview"
      command="hardcover stats"
      className="pt-8"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          index={0}
          label="Books read"
          icon={LibraryIcon}
          value={stats.read}
          action={
            stats.since && (
              <Badge className="@max-[11rem]/card-header:hidden">
                Since {stats.since}
              </Badge>
            )
          }
        />
        <Stat index={1} label="Pages" icon={FileTextIcon} value={stats.pages} />
        <Stat
          index={2}
          label="Authors"
          icon={FeatherIcon}
          value={stats.authors}
        />
        {goal ? (
          <Stat
            index={3}
            label={`${goal.year} goal`}
            icon={TargetIcon}
            value={goal.done}
            unit={`of ${goal.target}`}
          />
        ) : (
          <Stat
            index={3}
            label="Series"
            icon={BookmarkIcon}
            value={stats.series}
          />
        )}
        <Stat
          index={4}
          label="Average book"
          icon={RulerIcon}
          value={stats.averagePages}
          unit="pages"
        />
        <Stat
          index={5}
          label="Rereads"
          icon={RepeatIcon}
          value={stats.rereads}
        />
        {longest && (
          <Stat
            index={6}
            label="Longest"
            icon={BookOpenTextIcon}
            value={longest.pages ?? 0}
            unit="pages"
            note={longest.title}
          />
        )}
        {oldest && (
          <Stat
            index={7}
            label="Oldest"
            icon={HistoryIcon}
            value={String(oldest.year)}
            note={oldest.title}
          />
        )}
      </div>
    </TerminalSection>
  )
}

// '08 rather than 2008, so twenty years fit on a phone
const shortYear = (year: string) => `’${year.slice(2)}`
// '90s rather than 1990s; older ones stay whole, as '60s could be either
const shortDecade = (decade: string) =>
  Number(decade.slice(0, 4)) >= 1950 ? `’${decade.slice(2)}` : decade

function Reading({ stats }: { stats: BookStats }) {
  const rows = useMemo(
    () => ({
      years: toRows(stats.years),
      decades: toRows(stats.decades),
      lengths: toRows(stats.lengths),
      ratings: toRows(stats.ratings),
    }),
    [stats]
  )
  return (
    <TerminalSection
      label="Reading"
      command="hardcover stats --by year"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <ColumnChart
          index={0}
          rows={rows.years}
          title="Books each year"
          icon={CalendarIcon}
          unit="book"
          tick={shortYear}
          ariaLabel="Books finished each year, rereads included"
        />
        <div className="grid gap-3 md:grid-cols-2">
          <ColumnChart
            index={1}
            rows={rows.decades}
            title="By decade published"
            icon={CalendarRangeIcon}
            unit="book"
            tick={shortDecade}
            ariaLabel="Books by the decade they came out"
          />
          <ColumnChart
            index={2}
            rows={rows.lengths}
            title="By length"
            icon={RulerIcon}
            unit="book"
            axisLabel="Pages"
            ariaLabel="Books by how many pages they have"
          />
        </div>
        {/* Only once something's been rated */}
        {rows.ratings.length > 0 && (
          <ColumnChart
            index={3}
            rows={rows.ratings}
            title="Ratings"
            icon={StarIcon}
            unit="book"
            ariaLabel="Books by the stars I gave them"
          />
        )}
      </div>
    </TerminalSection>
  )
}

function Kinds({ stats }: { stats: BookStats }) {
  const rows = useMemo(
    () => ({ genres: toRows(stats.genres), moods: toRows(stats.moods) }),
    [stats]
  )
  return (
    <TerminalSection
      label="Genres"
      command="hardcover stats --by tag"
      className="pt-12"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <RowChart
          index={0}
          rows={rows.genres}
          title="Genres"
          icon={TagIcon}
          unit="book"
          ariaLabel="Books by genre, counting each book's top three as readers tag them"
        />
        <RowChart
          index={1}
          rows={rows.moods}
          title="Moods"
          icon={SmileIcon}
          unit="book"
          ariaLabel="Books by mood, counting each book's top three as readers tag them"
        />
      </div>
    </TerminalSection>
  )
}

const finished = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function TopTens({ stats }: { stats: BookStats }) {
  return (
    <TerminalSection
      label="Top 10s"
      command="hardcover top --limit 10"
      className="pt-12"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <TopList
          title="Recently finished"
          icon={HistoryIcon}
          items={stats.recent.map((book) =>
            bookItem(
              book,
              book.finishedAt
                ? finished.format(new Date(book.finishedAt))
                : undefined
            )
          )}
        />
        <TopList
          title="Longest"
          icon={BookOpenTextIcon}
          items={stats.longestBooks.map((book) =>
            bookItem(book, `${grouped.format(book.pages ?? 0)} pages`)
          )}
        />
        <MeterList
          title="Authors"
          icon={UsersIcon}
          unit="books"
          items={stats.topAuthors}
        />
        {stats.topSeries.length > 0 && (
          <MeterList
            title="Series"
            icon={BookmarkIcon}
            unit="books"
            items={stats.topSeries}
          />
        )}
      </div>
    </TerminalSection>
  )
}

function Books() {
  const { stats } = Route.useLoaderData()
  const sections = useMemo(
    () =>
      (stats ? ["Overview", "Reading", "Genres", "Top 10s"] : []).map(
        (title) => ({ id: slug(title), title })
      ),
    [stats]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Books</h1>
        <p className="text-base text-muted-foreground">
          Every book I've read, from my shelf on Hardcover, back to the ones I
          wrote about on this blog in Spanish. Books without a date count in the
          totals but not in the years.
        </p>
      </section>

      {stats && stats.read > 0 ? (
        <>
          <PageContentsBar {...contents} />
          <PageContentsBody {...contents}>
            <Overview stats={stats} />
            <Reading stats={stats} />
            <Kinds stats={stats} />
            <TopTens stats={stats} />
          </PageContentsBody>
        </>
      ) : (
        <Unavailable source="Hardcover" className="py-16" />
      )}
    </main>
  )
}
