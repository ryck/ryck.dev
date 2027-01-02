import { cn } from "cn"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarCheckIcon,
  EarthIcon,
  EqualIcon,
  FlagIcon,
  HourglassIcon,
  MapPinIcon,
  PlaneIcon,
  SparklesIcon,
  TicketsPlaneIcon,
  TimerIcon,
  WarehouseIcon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useMemo } from "react"
import { Flag } from "@/components/flags/flag"
import { FlightMap } from "@/components/flight-map"
import { MeterList, Stat } from "@/components/stat-cards"
import { TerminalSection } from "@/components/terminal"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { FlightStats, PassportAirport, PassportYear } from "@/lib/flights"

const grouped = new Intl.NumberFormat("en-GB")

/** One line of a card's note, after a small icon. */
function NoteLine({
  icon: Icon,
  tone = "text-muted-foreground",
  children,
}: {
  icon: LucideIcon
  /** The icon's colour */
  tone?: string
  children: ReactNode
}) {
  return (
    <span className="flex items-center gap-1">
      <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", tone)} />
      {children}
    </span>
  )
}

/** "4 fewer than 2025", with a green arrow up for more, red down for fewer, or a muted equals sign. */
function against(
  current: number,
  other: PassportYear,
  pick: (year: PassportYear) => number,
  unit: string
) {
  const difference = current - pick(other)
  if (difference === 0) {
    return <NoteLine icon={EqualIcon}>Same as {other.year}</NoteLine>
  }
  const more = difference > 0
  return (
    <NoteLine
      icon={more ? ArrowUpIcon : ArrowDownIcon}
      tone={
        more
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-red-600 dark:text-red-400"
      }
    >
      {grouped.format(Math.abs(difference))}
      {unit} {more ? "more" : "fewer"} than {other.year}
    </NoteLine>
  )
}

/** The newest year, which may still be going. */
const lastYear = (year: string) =>
  Number(year) === new Date().getFullYear() ? (
    <NoteLine icon={HourglassIcon}>So far this year</NoteLine>
  ) : (
    <NoteLine icon={CalendarCheckIcon}>My latest year flying</NoteLine>
  )

/** Against the year before, and the year after or a note that it's the latest. */
function compare(
  current: number,
  {
    year,
    previous,
    next,
  }: { year: string; previous?: PassportYear; next?: PassportYear },
  pick: (year: PassportYear) => number,
  unit = ""
) {
  return (
    <span className="flex flex-col">
      {previous ? (
        against(current, previous, pick, unit)
      ) : (
        <NoteLine icon={SparklesIcon}>My first year flying</NoteLine>
      )}
      {/* Always a second line, so the cards keep their height between years */}
      {next ? against(current, next, pick, unit) : lastYear(year)}
    </span>
  )
}

const flightWord = (count: number) => (count === 1 ? "flight" : "flights")

/** "Santiago De Compostela, Spain", for each airport code. */
type Places = Map<string, string>

/** An airport's code, with where it is in a tooltip. */
function AirportCode({ iata, places }: { iata: string; places: Places }) {
  const place = places.get(iata)
  if (!place) return iata
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={<span className="cursor-help" aria-hidden="true" />}
        >
          {iata}
        </TooltipTrigger>
        <TooltipContent>{place}</TooltipContent>
      </Tooltip>
      {/* The tooltip only shows on hover, so it's read out here too */}
      <span className="sr-only">
        {iata} ({place})
      </span>
    </>
  )
}

/** An airport's code with its country's flag. */
function AirportFlag({
  airport,
  places,
}: {
  airport: PassportAirport
  places: Places
}) {
  return (
    <span className="flex items-center gap-1.5">
      <Flag
        code={airport.code}
        width={16}
        decorative
        className="h-3 w-4 rounded-[2px] ring-1 ring-foreground/10"
      />
      <AirportCode iata={airport.iata} places={places} />
    </span>
  )
}

export function FlightPassport({
  passport,
  airportLocations,
  countries,
  selected,
  onSelect,
}: {
  passport: Array<PassportYear>
  /** The year to show, falling back to the newest with flights */
  selected: string
  onSelect: (year: string) => void
  airportLocations: FlightStats["airportLocations"]
  /** For the countries' names in the airports' tooltips */
  countries: FlightStats["countryVisits"]
}) {
  const places = useMemo(() => {
    const names = new Map(countries.map(({ code, name }) => [code, name]))
    return new Map(
      airportLocations.map(({ iata, city, code }) => [
        iata,
        [city, names.get(code)].filter(Boolean).join(", "),
      ])
    )
  }, [airportLocations, countries])
  // Only years with flights, newest first
  const years = passport.filter(({ flights }) => flights > 0).toReversed()
  const year = years.find((each) => each.year === selected) ?? years[0]
  if (!year) return null
  const around = {
    year: year.year,
    previous: passport.find(
      (each) => Number(each.year) === Number(year.year) - 1
    ),
    next: passport.find((each) => Number(each.year) === Number(year.year) + 1),
  }
  const main = year.mainAirport

  return (
    <TerminalSection
      label="Passport"
      command="flighty passport"
      className="pt-8"
      action={
        <Select
          value={year.year}
          onValueChange={(value) => value && onSelect(value)}
        >
          <SelectTrigger aria-label="Year">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map((each) => (
              <SelectItem key={each.year} value={each.year}>
                {each.year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat
            index={0}
            label="Flights"
            icon={PlaneIcon}
            value={year.flights}
            note={compare(year.flights, around, (each) => each.flights)}
          />
          <Stat
            index={1}
            label="Distance"
            icon={EarthIcon}
            value={year.distanceKm}
            unit="km"
            note={compare(
              year.distanceKm,
              around,
              (each) => each.distanceKm,
              " km"
            )}
          />
          <Stat
            index={2}
            label="In the air"
            icon={TimerIcon}
            value={Math.round(year.minutes / 60)}
            unit="h"
            note={compare(
              Math.round(year.minutes / 60),
              around,
              (each) => Math.round(each.minutes / 60),
              "h"
            )}
          />
          <Stat
            index={3}
            label="Airports"
            icon={MapPinIcon}
            value={year.airports.length}
            note={compare(
              year.airports.length,
              around,
              (each) => each.airports.length
            )}
          />
          <Stat
            index={4}
            label="Airlines"
            icon={TicketsPlaneIcon}
            value={year.airlines.length}
            note={compare(
              year.airlines.length,
              around,
              (each) => each.airlines.length
            )}
          />
          <Stat
            index={5}
            label="Countries"
            icon={FlagIcon}
            value={year.countries.length}
            note={compare(
              year.countries.length,
              around,
              (each) => each.countries.length
            )}
          >
            <span className="flex flex-wrap justify-end gap-1">
              {year.countries.map((code) => (
                <Flag
                  key={code}
                  code={code}
                  width={16}
                  decorative
                  className="h-3 w-4 rounded-[2px] ring-1 ring-foreground/10"
                />
              ))}
            </span>
          </Stat>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <Card data-reveal className="gap-0 overflow-hidden p-0 md:col-span-2">
            <h3 className="sr-only">
              Map of the {year.routes.length} routes I flew in {year.year}
            </h3>
            <div className="h-80">
              {/* A new map for each year, so it frames that year's routes */}
              <FlightMap
                key={year.year}
                label={`Map of my flights in ${year.year}`}
                routes={year.routes}
                airports={airportLocations.filter(({ iata }) =>
                  year.airports.some((airport) => airport.iata === iata)
                )}
              />
            </div>
          </Card>
          {main && (
            <Card data-reveal>
              <CardHeader>
                <CardDescription className="flex items-center gap-1.5">
                  <WarehouseIcon aria-hidden="true" className="size-3.5" />
                  Main airport
                </CardDescription>
                <CardTitle className="text-5xl font-semibold tracking-tight">
                  <AirportCode iata={main.iata} places={places} />
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  {main.count} {flightWord(main.count)} started or ended here
                </p>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2 text-sm">
                  {main.destinations.map((airport) => (
                    <li
                      key={airport.iata}
                      className="flex items-center justify-between gap-2"
                    >
                      <AirportFlag airport={airport} places={places} />
                      <Badge variant="secondary" className="tabular-nums">
                        {airport.count}
                        <span className="sr-only">
                          {" "}
                          {flightWord(airport.count)}
                        </span>
                      </Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <Card data-reveal>
            <CardHeader>
              <CardDescription className="flex items-center gap-1.5">
                <MapPinIcon aria-hidden="true" className="size-3.5" />
                Airports
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-3 gap-y-5 text-sm">
                {year.airports.map((airport) => (
                  <li
                    key={airport.iata}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <span className="relative">
                      <Flag
                        code={airport.code}
                        width={80}
                        decorative
                        className="h-12 w-16 rounded-md ring-1 ring-foreground/10"
                      />
                      <Badge className="absolute -top-2 -right-3 h-5 min-w-5 px-1.5 tabular-nums">
                        {airport.count}
                        <span className="sr-only"> take-offs and landings</span>
                      </Badge>
                    </span>
                    <span className="font-medium">
                      <AirportCode iata={airport.iata} places={places} />
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <MeterList
            title="Airlines"
            icon={TicketsPlaneIcon}
            unit="flights"
            items={year.airlines}
          />
        </div>
      </div>
    </TerminalSection>
  )
}
