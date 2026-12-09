import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

/** Long haul is 4,000 km or more, whichever the countries */
export const ROUTE_TYPES = ["domestic", "international", "longHaul"] as const
export type RouteType = (typeof ROUTE_TYPES)[number]

/** Totals of past flights, sent by `pnpm flights:push` from Flighty. */
export type Flights = {
  flights: number
  distanceKm: number
  hours: number
  airports: number
  airlines: number
  countries: number
  /** Both airports in the same country */
  domestic: number
  international: number
  /** 4,000 km or more */
  longHaul: number
  /** Year of the first flight */
  since: number | null
  topRoutes: Array<{ route: string; count: number }>
  topAirlines: Array<{ name: string; count: number }>
  topAirports: Array<{ iata: string; city: string; count: number }>
  /** Every country flown to or from, by landings there (ISO alpha-2 codes) */
  countryVisits: Array<{ code: string; name: string; count: number }>
  /** Every route flown, either way, by IATA code */
  routes: Array<{ from: string; to: string; count: number; type: RouteType }>
  /** Every airport in `routes`, for the map */
  airportLocations: Array<{
    iata: string
    city: string
    /** ISO alpha-2 country code */
    code: string
    longitude: number
    latitude: number
  }>
  /** For /stats/flights. Missing from pushes before it was added */
  details?: FlightDetails
}

/** A label and how many: flights, or kilometres for distance by year. */
export type Tally = { label: string; count: number }

/** A flight at one end of the scale, without a date. */
export type Extreme = { route: string; distanceKm: number; minutes: number }

/** An airport, by code, with its country's ISO alpha-2 code for the flag. */
export type PassportAirport = { iata: string; code: string; count: number }

/** One year's totals, like Flighty's passport. */
export type PassportYear = {
  year: string
  flights: number
  distanceKm: number
  minutes: number
  /** Most take-offs and landings first */
  airports: Array<PassportAirport>
  airlines: Array<Tally>
  /** Countries by code, most landings first */
  countries: Array<string>
  /** The airport most flights started or ended at, and where they went */
  mainAirport:
    | (PassportAirport & { destinations: Array<PassportAirport> })
    | null
  routes: Flights["routes"]
}

/** More aggregates, for /stats/flights. Still no dates or flight numbers. */
export type FlightDetails = {
  /** Every year from the first flight to the last, even ones without */
  passport: Array<PassportYear>
  years: Array<Tally>
  distanceByYear: Array<Tally>
  /** January first */
  months: Array<Tally>
  /** Monday first */
  weekdays: Array<Tally>
  /** Local time at the airport, "00" to "23" */
  hours: Array<Tally>
  /** Flights by distance, shortest bucket first */
  distances: Array<Tally>
  /** Departures by how late they left the gate, with a known time */
  delays: Array<Tally>
  /** Average minutes late leaving the gate, early ones counting against */
  averageDelay: number | null
  aircraft: Array<Tally>
  manufacturers: Array<Tally>
  alliances: Array<Tally>
  /** The top 10s, where the totals have the top 5 */
  airlines: Array<Tally>
  airports: Array<Tally>
  longest: Extreme | null
  shortest: Extreme | null
}

export type FlightStats = Flights & { updatedAt: string }

const TOTALS = [
  "flights",
  "distanceKm",
  "hours",
  "airports",
  "airlines",
  "countries",
  "domestic",
  "international",
  "longHaul",
] as const

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0

/** Each row's text fields are strings and its count is a number. */
function rows<T extends { count: number }>(value: unknown, keys: string[]) {
  if (!Array.isArray(value)) return null
  const valid = value.every(
    (row) =>
      row &&
      isCount(row.count) &&
      keys.every((key) => typeof row[key] === "string")
  )
  // Only the known fields, so nothing else a sender adds gets stored
  return valid
    ? (value.map((row) =>
        Object.fromEntries(["count", ...keys].map((key) => [key, row[key]]))
      ) as T[])
    : null
}

/** Each airport has a code, a city and a place on the map. */
function locations(value: unknown): Flights["airportLocations"] | null {
  if (!Array.isArray(value)) return null
  const valid = value.every(
    (row) =>
      row &&
      typeof row.iata === "string" &&
      typeof row.city === "string" &&
      typeof row.code === "string" &&
      typeof row.longitude === "number" &&
      Math.abs(row.longitude) <= 180 &&
      typeof row.latitude === "number" &&
      Math.abs(row.latitude) <= 90
  )
  return valid
    ? value.map(({ iata, city, code, longitude, latitude }) => ({
        iata,
        city,
        code,
        longitude,
        latitude,
      }))
    : null
}

const DETAIL_TALLIES = [
  "years",
  "distanceByYear",
  "months",
  "weekdays",
  "hours",
  "distances",
  "delays",
  "aircraft",
  "manufacturers",
  "alliances",
  "airlines",
  "airports",
] as const

function extreme(value: unknown): Extreme | null | undefined {
  if (value === null) return null
  const row = value as Record<string, unknown> | undefined
  if (
    !row ||
    typeof row.route !== "string" ||
    !isCount(row.distanceKm) ||
    !isCount(row.minutes)
  ) {
    return undefined
  }
  return { route: row.route, distanceKm: row.distanceKm, minutes: row.minutes }
}

const isText = (value: unknown): value is string => typeof value === "string"

const passportAirports = (value: unknown) =>
  rows<PassportAirport>(value, ["iata", "code"])

/** The main airport, null for a year without flights, or undefined if it isn't shaped like one. */
function parseMainAirport(
  value: unknown
): PassportYear["mainAirport"] | undefined {
  if (value === null) return null
  const [airport] = passportAirports([value]) ?? []
  const destinations = passportAirports(
    (value as { destinations?: unknown } | undefined)?.destinations
  )
  return airport && destinations ? { ...airport, destinations } : undefined
}

/** Each year in a POSTed passport, or null if one isn't shaped like it. */
function parsePassport(value: unknown): Array<PassportYear> | null {
  if (!Array.isArray(value)) return null
  const years: Array<PassportYear> = []
  for (const entry of value) {
    const year = entry as Record<string, unknown> | null
    if (!year || typeof year !== "object") return null
    const airports = passportAirports(year.airports)
    const airlines = rows<Tally>(year.airlines, ["label"])
    const routes = rows<Flights["routes"][number]>(year.routes, [
      "from",
      "to",
      "type",
    ])
    const mainAirport = parseMainAirport(year.mainAirport)
    if (
      !isText(year.year) ||
      !isCount(year.flights) ||
      !isCount(year.distanceKm) ||
      !isCount(year.minutes) ||
      !airports ||
      !airlines ||
      !routes?.every(({ type }) => ROUTE_TYPES.includes(type)) ||
      !Array.isArray(year.countries) ||
      !year.countries.every(isText) ||
      mainAirport === undefined
    ) {
      return null
    }
    years.push({
      year: year.year,
      flights: year.flights,
      distanceKm: year.distanceKm,
      minutes: year.minutes,
      airports,
      airlines,
      countries: year.countries,
      mainAirport,
      routes,
    })
  }
  return years
}

/** The details in a POSTed body, or undefined if they aren't shaped like them. */
function parseDetails(value: unknown): FlightDetails | undefined {
  const data = value as Record<string, unknown> | null
  if (!data || typeof data !== "object") return undefined
  const tallies = DETAIL_TALLIES.map((key) => rows<Tally>(data[key], ["label"]))
  if (tallies.some((tally) => !tally)) return undefined
  const averageDelay = data.averageDelay
  if (
    averageDelay !== null &&
    !(typeof averageDelay === "number" && Number.isFinite(averageDelay))
  ) {
    return undefined
  }
  const passport = parsePassport(data.passport)
  if (!passport) return undefined
  const longest = extreme(data.longest)
  const shortest = extreme(data.shortest)
  if (longest === undefined || shortest === undefined) return undefined
  return {
    ...(Object.fromEntries(
      DETAIL_TALLIES.map((key, index) => [key, tallies[index]])
    ) as Pick<FlightDetails, (typeof DETAIL_TALLIES)[number]>),
    passport,
    averageDelay,
    longest,
    shortest,
  }
}

/** The totals in a POSTed body, or null if it isn't shaped like them. */
export function parseFlights(body: unknown): Flights | null {
  const data = body as Record<string, unknown> | null
  if (!data || typeof data !== "object") return null
  if (!TOTALS.every((key) => isCount(data[key]))) return null
  if (data.since !== null && !isCount(data.since)) return null

  const topRoutes = rows<Flights["topRoutes"][number]>(data.topRoutes, [
    "route",
  ])
  const topAirlines = rows<Flights["topAirlines"][number]>(data.topAirlines, [
    "name",
  ])
  const topAirports = rows<Flights["topAirports"][number]>(data.topAirports, [
    "iata",
    "city",
  ])
  const countryVisits = rows<Flights["countryVisits"][number]>(
    data.countryVisits,
    ["code", "name"]
  )
  const routeRows = rows<Flights["routes"][number]>(data.routes, [
    "from",
    "to",
    "type",
  ])
  const routes = routeRows?.every(({ type }) => ROUTE_TYPES.includes(type))
    ? routeRows
    : null
  const airportLocations = locations(data.airportLocations)
  const details =
    data.details === undefined ? undefined : parseDetails(data.details)
  if (data.details !== undefined && !details) return null
  if (
    !topRoutes ||
    !topAirlines ||
    !topAirports ||
    !countryVisits ||
    !routes ||
    !airportLocations
  ) {
    return null
  }

  return {
    flights: data.flights as number,
    distanceKm: data.distanceKm as number,
    hours: data.hours as number,
    airports: data.airports as number,
    airlines: data.airlines as number,
    countries: data.countries as number,
    domestic: data.domestic as number,
    international: data.international as number,
    longHaul: data.longHaul as number,
    since: data.since as number | null,
    topRoutes,
    topAirlines,
    topAirports,
    countryVisits,
    routes,
    airportLocations,
    ...(details && { details }),
  }
}

/** The latest flight totals, or null before the first push. */
export const getFlightStats = createServerFn({ method: "GET" }).handler(
  async (): Promise<FlightStats | null> => {
    setResponseHeader(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=86400"
    )
    try {
      // Imported here so the Blob and file system code stays on the server
      const { getFlights, tagFlightsResponse } =
        await import("@/lib/flights-store")
      // Pages showing these numbers are cleared from the CDN on each push
      await tagFlightsResponse()
      return await getFlights()
    } catch (error) {
      console.error("Flights: couldn't read the totals", error)
      return null
    }
  }
)
