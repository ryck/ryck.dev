import { createFileRoute } from "@tanstack/react-router"
import {
  CalendarDaysIcon,
  CalendarIcon,
  CalendarRangeIcon,
  CheckCheckIcon,
  ClapperboardIcon,
  EarthIcon,
  FilmIcon,
  HistoryIcon,
  HourglassIcon,
  LibraryIcon,
  MegaphoneIcon,
  RepeatIcon,
  RulerIcon,
  SunMoonIcon,
  TagIcon,
  TimerIcon,
  TvIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { Meter, MeterLabel, MeterValue } from "@/components/ui/meter"
import { site } from "@/content/site"
import { shareMeta } from "@/lib/og"
import { getPlexStats } from "@/lib/plex"
import type { PlexStats, PlexTally, PlexTitle } from "@/lib/plex"

const description =
  "The films and shows I watch, from my Plex server: hours, genres, decades, directors, and when I watch."

export const Route = createFileRoute("/stats/watch")({
  loader: async () => ({ stats: await getPlexStats() }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Films & TV",
        description,
        meta: "ryck.dev/stats/watch",
        path: "/stats/watch",
      }),
      { title: `Films & TV - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Watch,
})

const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/London",
})

const toRows = (tallies: Array<PlexTally>) =>
  tallies.map(({ label, count }) => ({ label, value: count }))

/** A film or show as the top 10s show it. */
const titleItem = (title: PlexTitle) => ({
  key: title.key,
  title: title.title,
  description: title.details,
  url: title.url,
  image: title.poster,
  playedAt: title.watchedAt,
})

/** 128 minutes as "2h 8m". */
function hoursAndMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

/** A top 10 as posters, big enough to recognise, each linked to its page. */
function PosterGrid({
  title,
  icon: Icon,
  items,
}: {
  title: string
  icon: LucideIcon
  items: Array<PlexTitle>
}) {
  return (
    <Card data-reveal>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon aria-hidden="true" className="size-3.5" />
          {title}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
          {items.map((item, index) => (
            <li key={item.key} className="min-w-0">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group/poster flex flex-col gap-1.5"
              >
                <span className="relative block aspect-[2/3] overflow-hidden rounded-md bg-muted ring-1 ring-foreground/10">
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover group-hover/poster:scale-105 motion-safe:transition-transform"
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted-foreground">
                      <Icon aria-hidden="true" className="size-6" />
                    </span>
                  )}
                  <Badge className="absolute top-1 left-1 h-5 min-w-5 px-1.5 tabular-nums">
                    {index + 1}
                  </Badge>
                </span>
                {/* The whole title on hover, as a long one is cut short */}
                <span
                  title={item.title}
                  className="truncate text-xs font-medium group-hover/poster:text-primary"
                >
                  {item.title}
                </span>
                <span className="-mt-1 truncate text-xs text-muted-foreground">
                  {item.details}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}

function MostWatched({ stats }: { stats: PlexStats }) {
  return (
    <TerminalSection
      label="Most watched"
      command="plex top --limit 10"
      className="pt-12"
    >
      <div className="grid gap-3 lg:grid-cols-2">
        <PosterGrid title="Films" icon={FilmIcon} items={stats.topFilms} />
        <PosterGrid title="Shows" icon={TvIcon} items={stats.topShows} />
      </div>
    </TerminalSection>
  )
}

function Overview({ stats }: { stats: PlexStats }) {
  return (
    <TerminalSection label="Overview" command="plex stats" className="pt-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat index={0} label="Films" icon={FilmIcon} value={stats.films} />
        <Stat index={1} label="Episodes" icon={TvIcon} value={stats.episodes} />
        <Stat
          index={2}
          label="Shows"
          icon={ClapperboardIcon}
          value={stats.shows}
        />
        <Stat
          index={3}
          label="Watched"
          icon={HourglassIcon}
          value={stats.filmHours + stats.showHours}
          unit="h"
        />
        <Stat
          index={4}
          label="Shows finished"
          icon={CheckCheckIcon}
          value={stats.showsFinished}
        />
        <Stat
          index={5}
          label="Rewatches"
          icon={RepeatIcon}
          value={stats.filmPlays - stats.films}
        />
        <Stat
          index={6}
          label="Average film"
          icon={TimerIcon}
          value={hoursAndMinutes(stats.averageFilm)}
        />
        <Stat
          index={7}
          label="Of the film library"
          icon={LibraryIcon}
          value={Math.round((stats.films / (stats.filmsInLibrary || 1)) * 100)}
          unit="%"
          action={
            <Badge className="@max-[11rem]/card-header:hidden">
              {stats.filmsInLibrary} films
            </Badge>
          }
        />
      </div>
    </TerminalSection>
  )
}

// '90s rather than 1990s, so a century of decades fits on a phone
const shortDecade = (decade: string) => `’${decade.slice(2)}`

function Films({ stats }: { stats: PlexStats }) {
  const rows = useMemo(
    () => ({
      decades: toRows(stats.filmDecades),
      lengths: toRows(stats.filmLengths),
      genres: toRows(stats.filmGenres),
      countries: toRows(stats.filmCountries),
    }),
    [stats]
  )
  return (
    <TerminalSection
      label="Films"
      command="plex films --stats"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <ColumnChart
            index={0}
            rows={rows.decades}
            title="Films by decade"
            icon={CalendarRangeIcon}
            unit="film"
            tick={shortDecade}
            ariaLabel="Films watched by the decade they came out"
          />
          <ColumnChart
            index={1}
            rows={rows.lengths}
            title="Films by length"
            icon={RulerIcon}
            unit="film"
            axisLabel="Minutes long"
            ariaLabel="Films watched by how many minutes long they are"
          />
          <RowChart
            index={2}
            rows={rows.genres}
            title="Genres"
            icon={TagIcon}
            unit="film"
            ariaLabel="Films watched by genre, counting each film in every genre it's in"
          />
          <RowChart
            index={3}
            rows={rows.countries}
            title="Countries"
            icon={EarthIcon}
            unit="film"
            ariaLabel="Films watched by the country they're from"
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <TopList
            title="Recently watched films"
            icon={HistoryIcon}
            verb="Watched"
            items={stats.recentFilms.map(titleItem)}
          />
          <MeterList
            title="Directors"
            icon={MegaphoneIcon}
            unit="films"
            items={stats.directors}
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Shows({ stats }: { stats: PlexStats }) {
  const genres = useMemo(() => toRows(stats.showGenres), [stats])
  return (
    <TerminalSection
      label="Shows"
      command="plex shows --stats"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <RowChart
            index={0}
            rows={genres}
            title="Genres"
            icon={TagIcon}
            unit="episode"
            ariaLabel="Episodes watched by genre, counting each episode in every genre its show is in"
          />
          {stats.almostFinished.length > 0 && (
            <Card data-reveal>
              <CardHeader>
                <CardDescription className="flex items-center gap-1.5">
                  <CheckCheckIcon aria-hidden="true" className="size-3.5" />
                  Almost finished
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {stats.almostFinished.map(({ title, progress }) => (
                  <Meter
                    key={title}
                    value={progress}
                    getAriaValueText={() => `${progress}% of the episodes`}
                  >
                    <MeterLabel className="truncate">{title}</MeterLabel>
                    <MeterValue>{() => `${progress}%`}</MeterValue>
                  </Meter>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </TerminalSection>
  )
}

// Every third hour, so a day's labels fit on a phone
const hourTick = (hour: string) => (Number(hour) % 3 === 0 ? hour : "")

function Lately({ stats }: { stats: PlexStats }) {
  const rows = useMemo(
    () => ({
      months: toRows(stats.months),
      weekdays: toRows(stats.weekdays),
      hours: toRows(stats.hours),
    }),
    [stats]
  )
  return (
    <TerminalSection label="Lately" command="plex history" className="pt-12">
      <div className="flex flex-col gap-3">
        {stats.since && (
          <p className="text-sm text-muted-foreground">
            Plex keeps a history since {fullDate.format(new Date(stats.since))},
            so these are from then.
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <ColumnChart
            index={0}
            rows={rows.months}
            title="Each month"
            icon={CalendarIcon}
            unit="play"
            ariaLabel="Films and episodes watched each month"
          />
          <ColumnChart
            index={1}
            rows={rows.weekdays}
            title="By day of the week"
            icon={CalendarDaysIcon}
            unit="play"
            ariaLabel="Films and episodes watched by day of the week"
          />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <ColumnChart
            index={2}
            rows={rows.hours}
            title="Time of day"
            icon={SunMoonIcon}
            unit="play"
            tick={hourTick}
            axisLabel="Hour finished, London time"
            ariaLabel="Films and episodes by the hour they were finished, in London time"
            className="md:col-span-2"
          />
          <TopList
            title="Recently watched"
            icon={HistoryIcon}
            verb="Watched"
            items={stats.recent.map(titleItem)}
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Watch() {
  const { stats } = Route.useLoaderData()
  const sections = useMemo(
    () =>
      (stats
        ? ["Overview", "Most watched", "Films", "Shows", "Lately"]
        : []
      ).map((title) => ({
        id: slug(title),
        title,
      })),
    [stats]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">
          Films &amp; TV
        </h1>
        <p className="text-base text-muted-foreground">
          The films and shows I watch, with the numbers from my Plex server at
          home: how long, what kind, and when. Updated every hour.
        </p>
      </section>

      {stats && stats.films + stats.episodes > 0 ? (
        <>
          <PageContentsBar {...contents} />
          <PageContentsBody {...contents}>
            <Overview stats={stats} />
            <MostWatched stats={stats} />
            <Films stats={stats} />
            <Shows stats={stats} />
            <Lately stats={stats} />
          </PageContentsBody>
        </>
      ) : (
        <Unavailable source="Plex" className="py-16" />
      )}
    </main>
  )
}
