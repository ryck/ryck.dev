import { createFileRoute } from "@tanstack/react-router"
import {
  CalendarsIcon,
  CarIcon,
  BookMarkedIcon,
  BriefcaseIcon,
  BuildingIcon,
  CakeIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ClockIcon,
  CodeIcon,
  ComponentIcon,
  DownloadIcon,
  EarthIcon,
  ExternalLinkIcon,
  FeatherIcon,
  FileTextIcon,
  FlagIcon,
  FlameIcon,
  FlameKindlingIcon,
  FlaskConicalIcon,
  FootprintsIcon,
  Gamepad2Icon,
  GlobeIcon,
  GitCommitHorizontalIcon,
  GitForkIcon,
  HeartPulseIcon,
  HistoryIcon,
  HourglassIcon,
  HouseIcon,
  LetterTextIcon,
  LibraryIcon,
  ListMusicIcon,
  MapPinIcon,
  MedalIcon,
  MicVocalIcon,
  MoonIcon,
  OrbitIcon,
  MilestoneIcon,
  MountainIcon,
  PartyPopperIcon,
  PlaneIcon,
  PlaneTakeoffIcon,
  RouteIcon,
  RulerIcon,
  StarIcon,
  SunIcon,
  TargetIcon,
  TagIcon,
  TicketsPlaneIcon,
  TimerIcon,
  TrendingUpIcon,
  TrophyIcon,
  WatchIcon,
  UsersIcon,
  ZapIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import type { Format } from "@number-flow/react"
import { AnimatedNumber } from "@/components/animated-number"
import { MeterList, Stat, TopList } from "@/components/stat-cards"
import { CountryTicker } from "@/components/country-ticker"
import { FlightMap } from "@/components/flight-map"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import { TerminalSection, slug } from "@/components/terminal"
import { Unavailable } from "@/components/unavailable"
import { Updated, clock, dayAndClock } from "@/components/updated"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { ActivityHeatmap } from "@/components/ui/activity-heatmap"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Meter, MeterLabel, MeterValue } from "@/components/ui/meter"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card"
import { experience } from "@/content/resume"
import { site } from "@/content/site"
import { careerStats } from "@/lib/experience"
import { getFlightStats } from "@/lib/flights"
import { getBookStats } from "@/lib/hardcover"
import type { BookStats } from "@/lib/hardcover"
import type { FlightStats } from "@/lib/flights"
import { getCarStats } from "@/lib/car"
import type { CarStats } from "@/lib/car"
import { getHealthStats, hasNumbers, healthDayCommand } from "@/lib/health"
import type { LatestHealth } from "@/lib/health"
import { lifeStats, secondsAlive } from "@/lib/life"
import { getGamingStats } from "@/lib/psn"
import type { GamingStats } from "@/lib/psn"
import siteStats from "virtual:site-stats"
import { NPM_PACKAGES, getGitHubStats, getNpmStats } from "@/lib/stats"
import type {
  Contributions as ContributionsData,
  GitHubStats,
} from "@/lib/stats"
import { shareMeta } from "@/lib/og"
import { getBlogStats } from "@/lib/posts"
import { SPOTIFY_RANGES, getSpotifyStats } from "@/lib/spotify"
import type { SpotifyRange, SpotifyStats } from "@/lib/spotify"

const description =
  "A few numbers about me: age, career, health, blog, GitHub, npm, music, books, games, flights, the car and my trip through space."

export const Route = createFileRoute("/stats/")({
  // Computed in the loader so server and client show the same numbers
  loader: async () => {
    const [github, spotify, npm, health, flights, gaming, books, car] =
      await Promise.all([
        getGitHubStats(),
        getSpotifyStats(),
        getNpmStats(),
        getHealthStats(),
        getFlightStats(),
        getGamingStats(),
        getBookStats(),
        getCarStats(),
      ])
    const now = new Date()
    return {
      life: lifeStats(now),
      career: careerStats(experience, now),
      blog: getBlogStats(),
      github,
      spotify,
      npm,
      health,
      flights,
      gaming,
      books,
      car,
    }
  },
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Stats",
        description,
        meta: "ryck.dev/stats",
        path: "/stats",
      }),
      { title: `Stats - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Stats,
})

const compact: Format = { notation: "compact", maximumFractionDigits: 1 }
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
/**
 * Seconds since I was born, ticking. It starts from the loader's count, so
 * the server and the browser agree, then counts on each second.
 */
function Seconds({ index, initial }: { index: number; initial: number }) {
  const [seconds, setSeconds] = useState(initial)
  useEffect(() => {
    const tick = () => setSeconds(secondsAlive(new Date()))
    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <Stat
      index={index}
      label="Seconds"
      icon={WatchIcon}
      value={seconds}
      // Ten digits only fit a quarter of the page a size down
      className="lg:[&_[data-slot=card-title]]:text-2xl"
    />
  )
}

function Languages({
  languages,
}: {
  languages: Array<{ name: string; repos: number }>
}) {
  const total = languages.reduce((sum, language) => sum + language.repos, 0)

  return (
    <Card data-reveal>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <CodeIcon aria-hidden="true" className="size-3.5" />
          Languages
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {languages.map(({ name, repos }) => (
          <Meter
            key={name}
            value={repos}
            max={total}
            getAriaValueText={(percent) =>
              `${repos} ${repos === 1 ? "repo" : "repos"}, ${percent}`
            }
          >
            <MeterLabel>{name}</MeterLabel>
            <MeterValue>{(percent) => `${repos} · ${percent}`}</MeterValue>
          </Meter>
        ))}
      </CardContent>
    </Card>
  )
}

const days = (count: number) => (count === 1 ? "day" : "days")

/** The last 12 months of contributions, day by day. Too wide for phones. */
function Activity({ contributions }: { contributions: ContributionsData }) {
  const { days: activity } = contributions

  return (
    <Card data-reveal className="max-lg:hidden">
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <CalendarDaysIcon aria-hidden="true" className="size-3.5" />
          Contributions
        </CardDescription>
        <CardAction>
          <Badge>Last 12 months</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ActivityHeatmap
          data={activity}
          startDate={activity.at(0)?.date}
          endDate={activity.at(-1)?.date}
          weekStartsOn={1}
          summary={(total) =>
            `${total.toLocaleString()} contributions in the last 12 months`
          }
          aria-label="GitHub contributions in the last 12 months"
          className="[&_table]:mx-auto"
        />
      </CardContent>
    </Card>
  )
}

/** Streak cards, placed in the parent's grid after the other GitHub stats. */
function Streaks({ contributions }: { contributions: ContributionsData }) {
  const { streaks, busiestDay, year } = contributions

  return (
    <>
      <Stat
        index={5}
        label="Current streak"
        icon={FlameIcon}
        value={streaks.current}
        unit={days(streaks.current)}
      />
      <Stat
        index={6}
        label="Longest streak"
        icon={TrendingUpIcon}
        value={streaks.longest}
        unit={days(streaks.longest)}
        action={<Badge>In {year}</Badge>}
      />
      {busiestDay && (
        <Stat
          index={7}
          label="Busiest day"
          icon={ZapIcon}
          value={busiestDay.count}
          unit="contributions"
          action={
            // Only when the card has room beside the number
            <Badge
              render={<time dateTime={busiestDay.date} />}
              className="@max-[11rem]/card-header:hidden"
            >
              {fullDate.format(new Date(busiestDay.date))}
            </Badge>
          }
        />
      )}
    </>
  )
}

function TopRepos({ repos }: { repos: GitHubStats["topRepos"] }) {
  return (
    <Card data-reveal>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <TrophyIcon aria-hidden="true" className="size-3.5" />
          Top repos
        </CardDescription>
      </CardHeader>
      {/* Inset so each row's hover background sits inside the card's padding */}
      <CardContent className="px-1.5">
        <ItemGroup className="gap-0">
          {repos.map((repo) => (
            <li key={repo.name}>
              <Item
                size="xs"
                render={
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <ItemContent>
                  <ItemTitle className="font-mono">{repo.name}</ItemTitle>
                </ItemContent>
                <ItemActions className="text-muted-foreground tabular-nums">
                  ★ {repo.stars}
                </ItemActions>
              </Item>
            </li>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}

function Health({ health }: { health: LatestHealth }) {
  const { metrics } = health
  const stats = [
    { label: "Steps", icon: FootprintsIcon, value: metrics.steps },
    {
      label: "Exercise",
      icon: TimerIcon,
      value: metrics.exerciseMinutes,
      unit: "min",
    },
    {
      label: "Active energy",
      icon: FlameKindlingIcon,
      value: metrics.activeEnergyKcal,
      unit: "kcal",
    },
    {
      label: "Flights climbed",
      icon: MountainIcon,
      value: metrics.flightsClimbed,
    },
  ].filter(
    (stat): stat is typeof stat & { value: number } => stat.value != null
  )

  return (
    <TerminalSection
      label="Health"
      // Before any arrive today, the last numbers sent, dated
      command={healthDayCommand(health)}
      to="/stats/health"
      className="pt-12"
      action={
        <Updated
          at={health.updatedAt}
          icon={ClockIcon}
          format={health.daysAgo === 0 ? clock : dayAndClock}
        />
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat, index) => (
          <Stat
            key={stat.label}
            index={index}
            format={{ maximumFractionDigits: 0 }}
            {...stat}
          />
        ))}
      </div>
    </TerminalSection>
  )
}

// A month's days, several months, and an orbit round the Sun
const ranges: Record<SpotifyRange, { label: string; icon: LucideIcon }> = {
  short_term: { label: "4 weeks", icon: CalendarDaysIcon },
  medium_term: { label: "6 months", icon: CalendarsIcon },
  long_term: { label: "1 year", icon: OrbitIcon },
}

function Spotify({ stats }: { stats: SpotifyStats }) {
  const [range, setRange] = useState<SpotifyRange>("short_term")
  const { artists, tracks } = stats.top[range]

  return (
    <TerminalSection
      label="Music"
      command="spotify top --limit 5"
      to="/stats/music"
      className="pt-12"
      action={
        <ToggleGroup
          aria-label="Listening period"
          variant="outline"
          size="sm"
          spacing={0}
          value={[range]}
          onValueChange={(value) => {
            // Ignore deselecting the active item; one period is always picked
            if (value[0]) setRange(value[0] as SpotifyRange)
          }}
        >
          {SPOTIFY_RANGES.map((value) => {
            const { label, icon: Icon } = ranges[value]
            return (
              <ToggleGroupItem key={value} value={value}>
                <Icon aria-hidden="true" data-icon="inline-start" />
                {label}
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TopList
          title="Top artists"
          icon={MicVocalIcon}
          items={artists.map((artist) => ({
            key: artist.url,
            title: artist.name,
            url: artist.url,
            image: artist.image,
          }))}
        />
        <TopList
          title="Top tracks"
          icon={ListMusicIcon}
          items={tracks.map((track) => ({
            key: track.url,
            title: track.title,
            description: track.artists,
            url: track.url,
            image: track.albumArt,
          }))}
        />
        {stats.recent && stats.recent.length > 0 && (
          <TopList
            title="Recently played"
            icon={HistoryIcon}
            items={stats.recent.map((track) => ({
              key: `${track.url}-${track.playedAt}`,
              title: track.title,
              description: track.artists,
              url: track.url,
              image: track.albumArt,
              playedAt: track.playedAt,
            }))}
          />
        )}
      </div>
    </TerminalSection>
  )
}

const grouped = new Intl.NumberFormat("en-GB")

const finishedMonth = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function Books({ stats }: { stats: BookStats }) {
  return (
    <TerminalSection
      label="Books"
      command="hardcover stats"
      to="/stats/books"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            index={0}
            label="Books read"
            icon={LibraryIcon}
            value={stats.read}
          />
          <Stat
            index={1}
            label="Pages"
            icon={FileTextIcon}
            value={stats.pages}
          />
          <Stat
            index={2}
            label="Authors"
            icon={FeatherIcon}
            value={stats.authors}
          />
          {stats.goal ? (
            <Stat
              index={3}
              label={`${stats.goal.year} goal`}
              icon={TargetIcon}
              value={stats.goal.done}
              unit={`of ${stats.goal.target}`}
            />
          ) : (
            <Stat
              index={3}
              label="Average book"
              icon={RulerIcon}
              value={stats.averagePages}
              unit="pages"
            />
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <TopList
            title="Recently finished"
            icon={HistoryIcon}
            items={stats.recent.slice(0, 5).map((book) => ({
              key: book.key,
              title: book.title,
              description: [
                book.author,
                book.finishedAt &&
                  finishedMonth.format(new Date(book.finishedAt)),
              ]
                .filter(Boolean)
                .join(" · "),
              url: book.url,
              image: book.cover,
            }))}
          />
          <MeterList
            title="Authors"
            icon={UsersIcon}
            unit="books"
            items={stats.topAuthors.slice(0, 5)}
          />
          <MeterList
            title="Genres"
            icon={TagIcon}
            unit="books"
            items={stats.genres.slice(0, 5)}
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Gaming({ stats }: { stats: GamingStats }) {
  const { platinum, gold, silver, bronze } = stats.trophies

  return (
    <TerminalSection
      label="Games"
      command="psn stats"
      to="/stats/games"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            index={0}
            label="Played"
            icon={HourglassIcon}
            value={stats.hours}
            unit="h"
          />
          <Stat
            index={1}
            label="Games"
            icon={Gamepad2Icon}
            value={stats.games}
          />
          <Stat
            index={2}
            label="Trophy level"
            icon={MedalIcon}
            value={stats.trophyLevel}
          />
          <Stat
            index={3}
            label="Trophies"
            icon={TrophyIcon}
            value={platinum + gold + silver + bronze}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <TopList
            title="Most played"
            icon={TimerIcon}
            items={stats.top.map((game) => ({
              key: `${game.url}-${game.console}`,
              title: game.title,
              description: `${game.console} · ${grouped.format(game.hours)}h`,
              url: game.url,
              image: game.cover,
            }))}
          />
          <TopList
            title="Recently played"
            icon={HistoryIcon}
            items={stats.recent.map((game) => ({
              key: `${game.url}-${game.console}`,
              title: game.title,
              description: `${game.console} · ${grouped.format(game.hours)}h`,
              url: game.url,
              image: game.cover,
              playedAt: game.playedAt,
            }))}
          />
          <Card data-reveal>
            <CardHeader>
              <CardDescription className="flex items-center gap-1.5">
                <TrophyIcon aria-hidden="true" className="size-3.5" />
                Almost platinum
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {stats.almostDone.map(({ title, progress }) => (
                <Meter
                  key={title}
                  value={progress}
                  getAriaValueText={() => `${progress}% of the trophies`}
                >
                  <MeterLabel className="truncate">{title}</MeterLabel>
                  <MeterValue>{() => `${progress}%`}</MeterValue>
                </Meter>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </TerminalSection>
  )
}

/** The flight count, which shows how many were domestic, international and long haul on hover. */
function FlightTypes({ stats }: { stats: FlightStats }) {
  const types = [
    { label: "Domestic", icon: HouseIcon, count: stats.domestic },
    { label: "International", icon: GlobeIcon, count: stats.international },
    {
      label: "Long haul",
      icon: MilestoneIcon,
      count: stats.longHaul,
      note: "4,000 km or more",
    },
  ]
  const summary = types
    .map(({ label, count }) => `${count} ${label.toLowerCase()}`)
    .join(", ")

  return (
    <HoverCard>
      <HoverCardTrigger
        // A button, so it can be reached and opened from the keyboard too
        render={<button type="button" className="cursor-help" />}
      >
        <AnimatedNumber value={stats.flights} />
        {/* The card only shows on hover or focus, so it's read out here too */}
        <span className="sr-only">: {summary}</span>
      </HoverCardTrigger>
      <HoverCardContent
        align="start"
        className="w-56 font-sans text-sm font-normal tracking-normal"
      >
        <dl className="flex flex-col gap-2">
          {types.map(({ label, icon: Icon, count, note }) => (
            <div key={label} className="flex items-center gap-2">
              <Icon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
              />
              <dt className="flex-1">
                {note ? (
                  <>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span className="cursor-help" aria-hidden="true" />
                        }
                      >
                        {label}
                      </TooltipTrigger>
                      <TooltipContent>{note}</TooltipContent>
                    </Tooltip>
                    {/* The tooltip only shows on hover, so it's read out here too */}
                    <span className="sr-only">
                      {label} ({note})
                    </span>
                  </>
                ) : (
                  label
                )}
              </dt>
              <dd>
                <Badge className="tabular-nums">{count}</Badge>
              </dd>
            </div>
          ))}
        </dl>
      </HoverCardContent>
    </HoverCard>
  )
}

/** Earth's circumference at the equator */
const EARTH_KM = 40_075

function Flights({ stats }: { stats: FlightStats }) {
  const lists = [
    {
      title: "Top routes",
      icon: RouteIcon,
      unit: "flights",
      items: stats.topRoutes.map(({ route, count }) => ({
        label: route,
        count,
      })),
    },
    {
      title: "Top airlines",
      icon: TicketsPlaneIcon,
      unit: "flights",
      items: stats.topAirlines.map(({ name, count }) => ({
        label: name,
        count,
      })),
    },
    {
      title: "Top airports",
      icon: PlaneTakeoffIcon,
      unit: "visits",
      items: stats.topAirports.map(({ iata, city, count }) => ({
        label: `${iata} · ${city}`,
        count,
      })),
    },
  ]

  return (
    <TerminalSection
      label="Flights"
      command="flighty stats"
      to="/stats/flights"
      className="pt-12"
      action={
        <Updated at={stats.updatedAt} icon={CalendarIcon} format={fullDate} />
      }
    >
      <div className="flex flex-col gap-3">
        {/* On phones the wide cards take a whole row; dense fills the gaps */}
        <div className="grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat
            index={0}
            label="Flights"
            icon={PlaneIcon}
            // Pushes from before the types were counted don't have them
            value={
              stats.longHaul === undefined ? (
                stats.flights
              ) : (
                <FlightTypes stats={stats} />
              )
            }
            action={stats.since && <Badge>Since {stats.since}</Badge>}
          />
          <Stat
            index={1}
            label="Distance"
            icon={EarthIcon}
            className="max-sm:col-span-2"
            value={stats.distanceKm}
            unit="km"
            action={
              <Badge>
                {(stats.distanceKm / EARTH_KM).toFixed(1)}× around the Earth
              </Badge>
            }
          />
          <Stat
            index={2}
            label="In the air"
            icon={TimerIcon}
            // Days and hours, like the Flighty app
            value={
              <>
                {stats.hours >= 24 && (
                  <>
                    <AnimatedNumber value={Math.floor(stats.hours / 24)} />
                    <span className="ms-1 me-2 text-sm font-normal text-muted-foreground">
                      d
                    </span>
                  </>
                )}
                <AnimatedNumber value={stats.hours % 24} />
                <span className="ms-1 text-sm font-normal text-muted-foreground">
                  h
                </span>
              </>
            }
          />
          <Stat
            index={3}
            label="Airports"
            icon={MapPinIcon}
            value={stats.airports}
          />
          <Stat
            index={4}
            label="Airlines"
            icon={TicketsPlaneIcon}
            value={stats.airlines}
          />
          <Stat
            index={5}
            label="Countries"
            icon={FlagIcon}
            className="max-sm:col-span-2"
            value={stats.countries}
          />
        </div>
        {/* Missing until the first push that sends them */}
        {stats.routes?.length > 0 && (
          <Card data-reveal className="gap-0 overflow-hidden p-0">
            <h3 className="sr-only">
              Map of the {stats.routes.length} routes I've flown
            </h3>
            <div className="h-80">
              <FlightMap
                routes={stats.routes}
                airports={stats.airportLocations}
              />
            </div>
            {stats.countryVisits?.length > 0 && (
              <CountryTicker countries={stats.countryVisits} />
            )}
          </Card>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          {lists.map(({ title, icon: Icon, unit, items }) => (
            <Card key={title} data-reveal>
              <CardHeader>
                <CardDescription className="flex items-center gap-1.5">
                  <Icon aria-hidden="true" className="size-3.5" />
                  {title}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {items.map(({ label, count }) => (
                  <Meter
                    key={label}
                    value={count}
                    max={items[0].count}
                    getAriaValueText={() => `${count} ${unit}`}
                  >
                    <MeterLabel className="truncate">{label}</MeterLabel>
                    <MeterValue>{() => count}</MeterValue>
                  </Meter>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </TerminalSection>
  )
}

function Car({ stats }: { stats: CarStats }) {
  return (
    <TerminalSection
      label="Car"
      command="obd trips"
      to="/stats/car"
      className="pt-12"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat index={0} label="Trips" icon={CarIcon} value={stats.trips} />
        <Stat
          index={1}
          label="Distance"
          icon={RouteIcon}
          value={stats.distanceKm}
          // Tenths only while they matter
          format={{ maximumFractionDigits: stats.distanceKm < 100 ? 1 : 0 }}
          unit="km"
        />
        <Stat
          index={2}
          label="Behind the wheel"
          icon={TimerIcon}
          value={stats.drivingHours}
          format={{ maximumFractionDigits: 1 }}
          unit="h"
        />
        <Stat
          index={3}
          label="Average trip"
          icon={RulerIcon}
          value={stats.avgTripKm}
          format={{ maximumFractionDigits: 1 }}
          unit="km"
        />
      </div>
    </TerminalSection>
  )
}

function BirthdayBadge({ daysLeft }: { daysLeft: number }) {
  const label =
    daysLeft === 0
      ? "Happy day!"
      : `Birthday in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Badge className="cursor-help tabular-nums" aria-hidden="true" />
          }
        >
          {daysLeft === 0 ? <PartyPopperIcon /> : `-${daysLeft}`}
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      {/* The tooltip only shows on hover, so the countdown is read out here too */}
      <span className="sr-only">{label}</span>
    </>
  )
}

function Stats() {
  const {
    life,
    career,
    blog,
    github,
    spotify,
    npm,
    health,
    flights,
    gaming,
    books,
    car,
  } = Route.useLoaderData()
  const showHealth = health !== null && hasNumbers(health)
  // The sections in the order they show, leaving out the ones with no data
  const sections = useMemo(
    () =>
      [
        "Age",
        "Career",
        "Blog",
        "This site",
        "GitHub",
        npm && "npm",
        showHealth && "Health",
        spotify && "Music",
        books && books.read > 0 && "Books",
        gaming && gaming.games > 0 && "Games",
        flights && flights.flights > 0 && "Flights",
        car && "Car",
        "Space",
      ]
        .filter((title): title is string => Boolean(title))
        .map((title) => ({ id: slug(title), title })),
    [showHealth, npm, spotify, books, gaming, flights, car]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Stats</h1>
        <p className="text-base text-muted-foreground">
          A few numbers about me, updated automatically.
        </p>
      </section>

      <PageContentsBar {...contents} />
      <PageContentsBody {...contents}>
        <TerminalSection label="Age" command="cat ~/age" className="pt-8">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              index={0}
              label="Years"
              icon={CakeIcon}
              value={life.years}
              action={<BirthdayBadge daysLeft={life.daysToBirthday} />}
            />
            <Stat
              index={1}
              label="Months"
              icon={CalendarIcon}
              value={life.months}
            />
            <Stat
              index={2}
              label="Days"
              icon={CalendarDaysIcon}
              value={life.days}
            />
            <Seconds index={3} initial={life.seconds} />
          </div>
        </TerminalSection>

        <TerminalSection
          label="Career"
          command="cat ~/resume"
          className="pt-12"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat
              index={0}
              label="Years"
              icon={BriefcaseIcon}
              value={career.years}
              action={<Badge>Since {career.since}</Badge>}
            />
            <Stat
              index={1}
              label="Companies"
              icon={BuildingIcon}
              value={career.companies}
            />
            <Stat
              index={2}
              label="Current role"
              icon={TimerIcon}
              value={career.current.length}
              action={
                <Badge className="@max-[11rem]/card-header:hidden">
                  {career.current.company}
                </Badge>
              }
            />
            <Stat
              index={3}
              label="Longest stay"
              icon={HourglassIcon}
              value={career.longest.years}
              unit="y"
              action={
                <Badge className="@max-[11rem]/card-header:hidden">
                  {career.longest.company}
                </Badge>
              }
            />
          </div>
        </TerminalSection>

        <TerminalSection
          label="Blog"
          command="wc -w ~/blog/*.mdx"
          className="pt-12"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat
              index={0}
              label="Posts"
              icon={FileTextIcon}
              value={blog.posts}
              action={blog.since && <Badge>Since {blog.since}</Badge>}
            />
            <Stat
              index={1}
              label="Words"
              icon={LetterTextIcon}
              value={blog.words}
              format={compact}
            />
            <Stat
              index={2}
              label="Reading time"
              icon={ClockIcon}
              value={Math.round(blog.readingMinutes / 60)}
              unit="h"
            />
            {blog.topCategory && (
              <Stat
                index={3}
                label="Top category"
                icon={TagIcon}
                value={
                  <span className="truncate">{blog.topCategory.name}</span>
                }
                action={
                  <Badge className="@max-[11rem]/card-header:hidden">
                    {blog.topCategory.count} posts
                  </Badge>
                }
              />
            )}
          </div>
        </TerminalSection>

        <TerminalSection
          label="This site"
          command="git log --oneline | wc -l"
          className="pt-12"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {github?.site && (
              <Stat
                index={0}
                label="Commits"
                icon={GitCommitHorizontalIcon}
                value={github.site.commits}
                action={
                  <Badge>
                    Since {monthYear.format(new Date(github.site.createdAt))}
                  </Badge>
                }
              />
            )}
            <Stat
              index={1}
              label="Tests"
              icon={FlaskConicalIcon}
              value={siteStats.tests}
              action={
                <Badge className="@max-[11rem]/card-header:hidden">
                  {siteStats.stories} stories
                </Badge>
              }
            />
            <Stat
              index={2}
              label="Components"
              icon={ComponentIcon}
              value={siteStats.components}
            />
            <Stat
              index={3}
              label="Lines of code"
              icon={CodeIcon}
              value={siteStats.lines}
              format={compact}
            />
          </div>
        </TerminalSection>

        <TerminalSection
          label="GitHub"
          command="gh api users/ryck"
          className="pt-12"
          action={
            <a
              href="https://github.com/ryck"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              @ryck
              <ExternalLinkIcon className="size-3.5" />
            </a>
          }
        >
          {github ? (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat
                  index={0}
                  label="Repos"
                  icon={BookMarkedIcon}
                  value={github.publicRepos}
                />
                <Stat
                  index={1}
                  label="Stars"
                  icon={StarIcon}
                  value={github.stars}
                />
                <Stat
                  index={2}
                  label="Forks"
                  icon={GitForkIcon}
                  value={github.forks}
                />
                <Stat
                  index={3}
                  label="Followers"
                  icon={UsersIcon}
                  value={github.followers}
                />
                <Stat
                  index={4}
                  label="Commits"
                  icon={GitCommitHorizontalIcon}
                  value={github.commits ?? "–"}
                />
                {github.contributions && (
                  <Streaks contributions={github.contributions} />
                )}
              </div>
              {github.contributions && (
                <Activity contributions={github.contributions} />
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {github.languages.length > 0 && (
                  <Languages languages={github.languages} />
                )}
                {github.topRepos.length > 0 && (
                  <TopRepos repos={github.topRepos} />
                )}
              </div>
            </div>
          ) : (
            <Unavailable source="GitHub" />
          )}
        </TerminalSection>

        {npm && (
          <TerminalSection
            label="npm"
            command={`npm-stat ${NPM_PACKAGES.join(" ")}`}
            className="pt-12"
            action={
              <a
                href="https://www.npmjs.com/~ryck"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                ~ryck
                <ExternalLinkIcon className="size-3.5" />
              </a>
            }
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat
                index={0}
                label="Last week"
                icon={DownloadIcon}
                value={npm.week}
                unit="downloads"
              />
              <Stat
                index={1}
                label="Last month"
                icon={DownloadIcon}
                value={npm.month}
                unit="downloads"
              />
              <Stat
                index={2}
                label="Last year"
                icon={DownloadIcon}
                value={npm.year}
                unit="downloads"
              />
            </div>
          </TerminalSection>
        )}

        {/* Hidden when the last export had nothing in it */}
        {showHealth && <Health health={health} />}

        {spotify && <Spotify stats={spotify} />}

        {books && books.read > 0 && <Books stats={books} />}

        {gaming && gaming.games > 0 && <Gaming stats={gaming} />}

        {flights && flights.flights > 0 && <Flights stats={flights} />}

        {car && <Car stats={car} />}

        <TerminalSection label="Space" command="cat ~/space" className="pt-12">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              index={0}
              label="Moon orbits"
              icon={MoonIcon}
              value={life.moonOrbits}
              note="Lunar cycles since I was born"
            />
            <Stat
              index={1}
              label="Moon distance"
              icon={RulerIcon}
              value={life.moonDistanceCm}
              prefix="+"
              unit="cm"
              note="Further away since I was born"
            />
            <Stat
              index={2}
              label="Distance travelled"
              icon={EarthIcon}
              value={life.distanceKm}
              format={compact}
              unit="km"
              note="Spinning with the Earth"
            />
            <Stat
              index={3}
              label="Around the Sun"
              icon={SunIcon}
              value={life.sunOrbitKm}
              format={compact}
              unit="km"
              note="Riding the Earth's orbit"
            />
            <Stat
              index={4}
              label="Around the galaxy"
              icon={OrbitIcon}
              value={life.galaxyOrbitKm}
              format={compact}
              unit="km"
              note="With the Sun, round the Milky Way"
            />
            <Stat
              index={5}
              label="Heartbeats"
              icon={HeartPulseIcon}
              value={life.heartbeats}
              format={compact}
              note="At about 70 a minute"
            />
          </div>
        </TerminalSection>
      </PageContentsBody>
    </main>
  )
}
