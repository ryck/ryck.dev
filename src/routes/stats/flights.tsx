import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  AlarmClockIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CalendarRangeIcon,
  EarthIcon,
  FactoryIcon,
  FlagIcon,
  HandshakeIcon,
  MapPinIcon,
  MilestoneIcon,
  MoveHorizontalIcon,
  PlaneIcon,
  PlaneLandingIcon,
  PlaneTakeoffIcon,
  RouteIcon,
  RulerIcon,
  SunMoonIcon,
  TicketsPlaneIcon,
  TimerIcon,
} from "lucide-react"
import { useMemo } from "react"
import { AnimatedNumber } from "@/components/animated-number"
import { ColumnChart, RowChart } from "@/components/bar-charts"
import { CountryTicker } from "@/components/country-ticker"
import { FlightMap } from "@/components/flight-map"
import { FlightPassport } from "@/components/flight-passport"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import { MeterList, Stat } from "@/components/stat-cards"
import { TerminalSection, slug } from "@/components/terminal"
import { Unavailable } from "@/components/unavailable"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { site } from "@/content/site"
import { getFlightStats } from "@/lib/flights"
import type { FlightDetails, FlightStats, Tally } from "@/lib/flights"
import { shareMeta } from "@/lib/og"

const description =
  "Every flight I've taken, from Flighty: distance, time in the air, when I fly, the planes, delays, and my top routes, airlines and airports."

type FlightsSearch = { year?: number }

export const Route = createFileRoute("/stats/flights")({
  // ?year=2026 picks the passport's year; without it, the current year
  validateSearch: (search: Record<string, unknown>): FlightsSearch => ({
    year: Number.isInteger(Number(search.year))
      ? Number(search.year)
      : undefined,
  }),
  loader: async () => ({
    stats: await getFlightStats(),
    thisYear: new Date().getFullYear(),
  }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Flights",
        description,
        meta: "ryck.dev/stats/flights",
        path: "/stats/flights",
      }),
      { title: `Flights - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Flights,
})

const grouped = new Intl.NumberFormat("en-GB")
/** Earth's circumference at the equator */
const EARTH_KM = 40_075

const kilometres = (km: number) => `${grouped.format(km)} km`

/** 581 minutes as "9h 41m". */
function hoursAndMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

const toRows = (tallies: Array<Tally>) =>
  tallies.map(({ label, count }) => ({ label, value: count }))

/** Days and hours, like the Flighty app. */
function DaysAndHours({ hours }: { hours: number }) {
  return (
    <>
      {hours >= 24 && (
        <>
          <AnimatedNumber value={Math.floor(hours / 24)} />
          <span className="ms-1 me-2 text-sm font-normal text-muted-foreground">
            d
          </span>
        </>
      )}
      <AnimatedNumber value={hours % 24} />
      <span className="ms-1 text-sm font-normal text-muted-foreground">h</span>
    </>
  )
}

function Overview({
  stats,
  details,
}: {
  stats: FlightStats
  details: FlightDetails
}) {
  const known = details.delays.reduce((sum, { count }) => sum + count, 0)
  // Early or within 15 minutes, as airlines count it
  const onTime = details.delays
    .slice(0, 2)
    .reduce((sum, { count }) => sum + count, 0)
  return (
    <TerminalSection label="Overview" command="flighty stats" className="pt-12">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          index={0}
          label="Flights"
          icon={PlaneIcon}
          value={stats.flights}
          action={
            stats.since && (
              <Badge className="@max-[11rem]/card-header:hidden">
                Since {stats.since}
              </Badge>
            )
          }
        />
        <Stat
          index={1}
          label="Distance"
          icon={EarthIcon}
          value={stats.distanceKm}
          unit="km"
        />
        <Stat
          index={2}
          label="Around the Earth"
          icon={RouteIcon}
          value={stats.distanceKm / EARTH_KM}
          format={{ maximumFractionDigits: 1 }}
          unit="×"
        />
        <Stat
          index={3}
          label="In the air"
          icon={TimerIcon}
          value={<DaysAndHours hours={stats.hours} />}
        />
        <Stat
          index={4}
          label="Airports"
          icon={MapPinIcon}
          value={stats.airports}
        />
        <Stat
          index={5}
          label="Airlines"
          icon={TicketsPlaneIcon}
          value={stats.airlines}
        />
        <Stat
          index={6}
          label="Countries"
          icon={FlagIcon}
          value={stats.countries}
        />
        {known > 0 && (
          <Stat
            index={7}
            label="Left on time"
            icon={AlarmClockIcon}
            value={Math.round((onTime / known) * 100)}
            unit="%"
            action={
              details.averageDelay !== null && (
                <Badge className="@max-[11rem]/card-header:hidden">
                  Avg {details.averageDelay}m late
                </Badge>
              )
            }
          />
        )}
      </div>
    </TerminalSection>
  )
}

function RouteMap({ stats }: { stats: FlightStats }) {
  return (
    <TerminalSection label="Map" command="flighty map" className="pt-12">
      <Card data-reveal className="gap-0 overflow-hidden p-0">
        <h3 className="sr-only">
          Map of the {stats.routes.length} routes I've flown
        </h3>
        <div className="h-96">
          <FlightMap routes={stats.routes} airports={stats.airportLocations} />
        </div>
        {stats.countryVisits.length > 0 && (
          <CountryTicker countries={stats.countryVisits} />
        )}
      </Card>
    </TerminalSection>
  )
}

// '22 rather than 2022, so the years fit on a phone
const shortYear = (year: string) => `’${year.slice(2)}`
// Every third hour, so a day's labels fit on a phone
const hourTick = (hour: string) => (Number(hour) % 3 === 0 ? hour : "")
// Where each bucket starts, so six fit on a phone
const bucketStart = (range: string) => range.split("–")[0] ?? ""

function When({ details }: { details: FlightDetails }) {
  const rows = useMemo(
    () => ({
      years: toRows(details.years),
      distanceByYear: toRows(details.distanceByYear),
      months: toRows(details.months),
      weekdays: toRows(details.weekdays),
      hours: toRows(details.hours),
    }),
    [details]
  )
  return (
    <TerminalSection
      label="When"
      command="flighty stats --by date"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <ColumnChart
            index={0}
            rows={rows.years}
            title="Flights each year"
            icon={CalendarIcon}
            unit="flight"
            tick={shortYear}
            ariaLabel="Flights taken each year"
          />
          <ColumnChart
            index={1}
            rows={rows.distanceByYear}
            title="Distance each year"
            icon={RulerIcon}
            unit="km"
            format={kilometres}
            tick={shortYear}
            ariaLabel="Kilometres flown each year"
          />
          <ColumnChart
            index={2}
            rows={rows.months}
            title="By month"
            icon={CalendarRangeIcon}
            unit="flight"
            ariaLabel="Flights by the month they left"
          />
          <ColumnChart
            index={3}
            rows={rows.weekdays}
            title="By day of the week"
            icon={CalendarDaysIcon}
            unit="flight"
            ariaLabel="Flights by the day of the week they left"
          />
        </div>
        <ColumnChart
          index={4}
          rows={rows.hours}
          title="Time of departure"
          icon={SunMoonIcon}
          unit="flight"
          tick={hourTick}
          axisLabel="Hour, local time at the airport"
          ariaLabel="Flights by the hour they were due to leave, in local time"
        />
      </div>
    </TerminalSection>
  )
}

function Distance({
  stats,
  details,
}: {
  stats: FlightStats
  details: FlightDetails
}) {
  const rows = useMemo(
    () => ({
      distances: toRows(details.distances),
      types: [
        { label: "Domestic", value: stats.domestic },
        { label: "International", value: stats.international },
        { label: "Long haul", value: stats.longHaul },
      ],
      delays: toRows(details.delays),
    }),
    [details, stats]
  )
  const { longest, shortest } = details
  return (
    <TerminalSection
      label="Distance"
      command="flighty stats --by distance"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {longest && (
            <Stat
              index={0}
              label="Longest flight"
              icon={MilestoneIcon}
              value={longest.distanceKm}
              unit="km"
              note={`${longest.route}, ${hoursAndMinutes(longest.minutes)}`}
            />
          )}
          {shortest && (
            <Stat
              index={1}
              label="Shortest flight"
              icon={MoveHorizontalIcon}
              value={shortest.distanceKm}
              unit="km"
              note={`${shortest.route}, ${hoursAndMinutes(shortest.minutes)}`}
            />
          )}
          <Stat
            index={2}
            label="Average flight"
            icon={RulerIcon}
            value={Math.round(stats.distanceKm / stats.flights)}
            unit="km"
          />
          <Stat
            index={3}
            label="Average time in the air"
            icon={TimerIcon}
            value={hoursAndMinutes(
              Math.round((stats.hours * 60) / stats.flights)
            )}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <ColumnChart
            index={0}
            rows={rows.distances}
            title="Flights by distance"
            icon={RulerIcon}
            unit="flight"
            tick={bucketStart}
            axisLabel="Kilometres"
            ariaLabel="Flights by how far they went, in kilometres"
          />
          <RowChart
            index={1}
            rows={rows.types}
            title="Domestic, international and long haul"
            icon={EarthIcon}
            unit="flight"
            ariaLabel="Flights within one country, between countries, and of 4,000 km or more"
          />
        </div>
        <ColumnChart
          index={2}
          rows={rows.delays}
          title="Leaving the gate"
          icon={AlarmClockIcon}
          unit="flight"
          ariaLabel="Flights by how late they left the gate, where the time is known"
        />
      </div>
    </TerminalSection>
  )
}

function Planes({ details }: { details: FlightDetails }) {
  const rows = useMemo(
    () => ({
      aircraft: toRows(details.aircraft),
      manufacturers: toRows(details.manufacturers),
      alliances: toRows(details.alliances),
    }),
    [details]
  )
  return (
    <TerminalSection
      label="Planes"
      command="flighty stats --by aircraft"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <RowChart
          index={0}
          rows={rows.aircraft}
          title="Aircraft"
          icon={PlaneIcon}
          unit="flight"
          ariaLabel="The aircraft I've flown on most"
        />
        <div className="grid gap-3 md:grid-cols-2">
          <RowChart
            index={1}
            rows={rows.manufacturers}
            title="Manufacturers"
            icon={FactoryIcon}
            unit="flight"
            ariaLabel="Flights by who made the plane"
          />
          <RowChart
            index={2}
            rows={rows.alliances}
            title="Alliances"
            icon={HandshakeIcon}
            unit="flight"
            ariaLabel="Flights by the airline's alliance"
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function TopTens({
  stats,
  details,
}: {
  stats: FlightStats
  details: FlightDetails
}) {
  const routes = stats.routes
    .slice(0, 10)
    .map(({ from, to, count }) => ({ label: `${from} ⇄ ${to}`, count }))
  const countries = stats.countryVisits
    .slice(0, 10)
    .map(({ name, count }) => ({ label: name, count }))
  return (
    <TerminalSection
      label="Top 10s"
      command="flighty top --limit 10"
      className="pt-12"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <MeterList
          title="Routes"
          icon={RouteIcon}
          unit="flights"
          items={routes}
        />
        <MeterList
          title="Airlines"
          icon={TicketsPlaneIcon}
          unit="flights"
          items={details.airlines}
        />
        <MeterList
          title="Airports"
          icon={PlaneTakeoffIcon}
          unit="take-offs and landings"
          items={details.airports}
        />
        <MeterList
          title="Countries"
          icon={PlaneLandingIcon}
          unit="landings"
          items={countries}
        />
      </div>
    </TerminalSection>
  )
}

function Flights() {
  const { stats, thisYear } = Route.useLoaderData()
  const { year = thisYear } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const details = stats?.details
  const sections = useMemo(
    () =>
      (details
        ? [
            "Passport",
            "Overview",
            "Map",
            "When",
            "Distance",
            "Planes",
            "Top 10s",
          ]
        : []
      ).map((title) => ({ id: slug(title), title })),
    [details]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Flights</h1>
        <p className="text-base text-muted-foreground">
          Every flight I've taken, from the Flighty app on my Mac. Times are
          local to each airport, and none of it says when I'll be away next.
        </p>
      </section>

      {stats && details && stats.flights > 0 ? (
        <>
          <PageContentsBar {...contents} />
          <PageContentsBody {...contents}>
            <FlightPassport
              passport={details.passport}
              airportLocations={stats.airportLocations}
              countries={stats.countryVisits}
              selected={String(year)}
              onSelect={(next) =>
                navigate({
                  search: { year: Number(next) },
                  replace: true,
                  resetScroll: false,
                })
              }
            />
            <Overview stats={stats} details={details} />
            <RouteMap stats={stats} />
            <When details={details} />
            <Distance stats={stats} details={details} />
            <Planes details={details} />
            <TopTens stats={stats} details={details} />
          </PageContentsBody>
        </>
      ) : (
        <Unavailable source="Flighty" className="py-16" />
      )}
    </main>
  )
}
