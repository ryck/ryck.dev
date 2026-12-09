import type { DatabaseSync } from "node:sqlite"
import type {
  Extreme,
  FlightDetails,
  Flights,
  PassportAirport,
  PassportYear,
  Tally,
} from "@/lib/flights"

// Script only: reads the Flighty macOS app's database for `pnpm flights:push`.
// Queries follow https://github.com/LukasHaas/flighty-mcp

const TOP = 5
// The longer lists on /stats/flights
const TOP_DETAILS = 10
// Long haul from 4,000 km, a common airline cut-off
const LONG_HAUL_KM = 4000

// Flights the owner was on (not just tracking, such as someone they're
// picking up) that have taken off and weren't cancelled. Flighty keeps flights
// added by hand, usually old ones, in tables of their own, so both are read,
// with the same column names. Flighty leaves isMyFlight at 0 on flights added
// by hand but still counts them in its Flighty Passport, so they aren't
// filtered on it. Gate to gate is actual, else Flighty's estimate, else
// scheduled, which matches the Passport; flights added by hand have no estimate.
const SOURCES = `
  SELECT f.departureAirportId, f.scheduledArrivalAirportId AS arrivalAirportId,
    f.airlineId, f.distance, f.departureScheduleGateOriginal AS departs,
    COALESCE(f.arrivalScheduleGateActual, f.arrivalScheduleGateEstimated,
      f.arrivalScheduleGateOriginal)
    - COALESCE(f.departureScheduleGateActual, f.departureScheduleGateEstimated,
      f.departureScheduleGateOriginal) AS seconds,
    f.equipmentModelName AS aircraft, f.equipmentManufacturer AS manufacturer,
    f.departureScheduleGateActual - f.departureScheduleGateOriginal AS delay
  FROM Flight f
  JOIN UserFlight uf ON uf.flightId = f.id
  WHERE uf.deleted IS NULL AND f.deleted IS NULL AND uf.userId = :owner
    AND uf.isMyFlight
    AND NOT f.isCancelled
    AND f.departureScheduleGateOriginal < unixepoch()
  UNION ALL
  SELECT m.departureAirportId, m.scheduledArrivalAirportId, m.airlineId,
    m.distance, m.departureScheduleGateOriginal,
    COALESCE(m.arrivalScheduleGateActual, m.arrivalScheduleGateOriginal)
    - COALESCE(m.departureScheduleGateActual, m.departureScheduleGateOriginal),
    m.equipmentModelName, m.equipmentManufacturer,
    m.departureScheduleGateActual - m.departureScheduleGateOriginal
  FROM ManualFlight m
  JOIN UserManualFlight umf ON umf.flightId = m.id
  WHERE umf.deleted IS NULL AND m.deleted IS NULL AND umf.userId = :owner
    AND NOT m.isCancelled
    AND m.departureScheduleGateOriginal < unixepoch()`

const FLOWN = `
  FROM (${SOURCES}) f
  JOIN Airport dep ON f.departureAirportId = dep.id
  JOIN Airport arr ON f.arrivalAirportId = arr.id
  JOIN Airline al ON f.airlineId = al.id`

// Both ends of every flight, for airport and country counts
const ENDS = `
  SELECT dep.iata AS iata, dep.city AS city, dep.country AS country,
    dep.countryCode AS code, dep.longitude AS longitude,
    dep.latitude AS latitude, 0 AS arrival ${FLOWN}
  UNION ALL
  SELECT arr.iata, arr.city, arr.country, arr.countryCode, arr.longitude,
    arr.latitude, 1 ${FLOWN}`

/** The owner's totals: aggregates only, no dates, flight numbers or seats. */
export function readFlights(db: DatabaseSync, owner: string): Flights {
  const params = { owner }

  const totals = db
    .prepare(
      `SELECT
         COUNT(*) AS flights,
         SUM(f.distance) AS distanceKm,
         SUM(f.seconds) / 3600.0 AS hours,
         MIN(strftime('%Y', f.departs, 'unixepoch')) AS since
       ${FLOWN}`
    )
    .get(params) as {
    flights: number
    distanceKm: number | null
    hours: number | null
    since: string | null
  }

  const places = db
    .prepare(
      `SELECT COUNT(DISTINCT iata) AS airports, COUNT(DISTINCT country) AS countries
       FROM (${ENDS})`
    )
    .get(params) as { airports: number; countries: number }

  const types = db
    .prepare(
      `SELECT
         SUM(UPPER(dep.countryCode) = UPPER(arr.countryCode)) AS domestic,
         SUM(UPPER(dep.countryCode) != UPPER(arr.countryCode)) AS international,
         SUM(f.distance >= ${LONG_HAUL_KM}) AS longHaul
       ${FLOWN}`
    )
    .get(params) as {
    domestic: number | null
    international: number | null
    longHaul: number | null
  }

  const airlines = db
    .prepare(`SELECT COUNT(DISTINCT al.id) AS count ${FLOWN}`)
    .get(params) as { count: number }

  const topAirlines = db
    .prepare(
      `SELECT al.name AS name, COUNT(*) AS count ${FLOWN}
       GROUP BY al.id ORDER BY count DESC, name LIMIT ${TOP}`
    )
    .all(params) as Flights["topAirlines"]

  // Either direction counts as the same route. All of them, for the map
  const routes = db
    .prepare(
      `SELECT MIN(dep.iata, arr.iata) AS a, MAX(dep.iata, arr.iata) AS b,
         COUNT(*) AS count,
         CASE
           WHEN MAX(f.distance) >= ${LONG_HAUL_KM} THEN 'longHaul'
           WHEN UPPER(dep.countryCode) = UPPER(arr.countryCode) THEN 'domestic'
           ELSE 'international'
         END AS type
       ${FLOWN}
       GROUP BY a, b ORDER BY count DESC, a, b`
    )
    .all(params) as Array<{
    a: string
    b: string
    count: number
    type: Flights["routes"][number]["type"]
  }>
  const topRoutes = routes.slice(0, TOP)

  // Where each airport is, for the map, to about a kilometre
  const airportLocations = db
    .prepare(
      `SELECT iata, city, UPPER(code) AS code, ROUND(longitude, 2) AS longitude,
         ROUND(latitude, 2) AS latitude
       FROM (${ENDS})
       GROUP BY iata ORDER BY iata`
    )
    .all(params) as Flights["airportLocations"]

  // Visits: every take-off and landing
  const topAirports = db
    .prepare(
      `SELECT iata, city, COUNT(*) AS count FROM (${ENDS})
       GROUP BY iata ORDER BY count DESC, iata LIMIT ${TOP}`
    )
    .all(params) as Flights["topAirports"]

  // Visits: landings in each country, so a round trip is one visit each way.
  // Countries only flown out of are kept, with none
  const countryVisits = db
    .prepare(
      `SELECT UPPER(code) AS code, country AS name, SUM(arrival) AS count
       FROM (${ENDS})
       GROUP BY UPPER(code) ORDER BY count DESC, name`
    )
    .all(params) as Flights["countryVisits"]

  return {
    flights: totals.flights,
    distanceKm: Math.round(totals.distanceKm ?? 0),
    hours: Math.round(totals.hours ?? 0),
    airports: places.airports,
    airlines: airlines.count,
    domestic: types.domestic ?? 0,
    international: types.international ?? 0,
    longHaul: types.longHaul ?? 0,
    countries: places.countries,
    since: totals.since ? Number(totals.since) : null,
    topRoutes: topRoutes.map(({ a, b, count }) => ({
      route: `${a} ⇄ ${b}`,
      count,
    })),
    // Plain objects, rather than the rows node:sqlite returns
    topAirlines: topAirlines.map((row) => ({ ...row })),
    topAirports: topAirports.map((row) => ({ ...row })),
    countryVisits: countryVisits.map((row) => ({ ...row })),
    routes: routes.map(({ a, b, count, type }) => ({
      from: a,
      to: b,
      count,
      type,
    })),
    airportLocations: airportLocations.map((row) => ({ ...row })),
    details: readDetails(db, params),
  }
}

// Shortest first; each starts at its number and runs to the next
const DISTANCE_BUCKETS = [0, 500, 1000, 2000, 4000, 8000]
const DELAY_BUCKETS = ["Early", "On time", "15–30m", "30–60m", "1h+"]
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const kilometres = new Intl.NumberFormat("en-GB")

/** Leaves out what Flighty doesn't know. */
const known = (values: Array<string | null>) =>
  values.filter((value): value is string => Boolean(value))

/** Counts by label, most first, or in the order given by `labels`. */
function tally(values: Array<string>, labels?: Array<string>, top?: number) {
  const counts = new Map<string, number>(labels?.map((label) => [label, 0]))
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  const rows: Array<Tally> = [...counts].map(([label, count]) => ({
    label,
    count,
  }))
  if (labels) return rows
  rows.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  return top ? rows.slice(0, top) : rows
}

/** Where a flight departs, in the airport's own time. */
function localTime(departs: number, zone: string | null) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "numeric",
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: zone ?? "UTC",
  }).formatToParts(new Date(departs * 1000))
  const part = (type: string) =>
    parts.find((each) => each.type === type)?.value ?? ""
  return {
    year: part("year"),
    month: MONTHS[Number(part("month")) - 1],
    weekday: part("weekday"),
    hour: part("hour"),
  }
}

type FlightRow = {
  distance: number | null
  seconds: number | null
  from: string
  to: string
  fromCode: string
  toCode: string
  airline: string
}

/** Airports by take-offs and landings, most first. */
function airportCounts(ends: Array<{ iata: string; code: string }>) {
  const counts = new Map<string, PassportAirport>()
  for (const { iata, code } of ends) {
    const airport = counts.get(iata) ?? { iata, code, count: 0 }
    airport.count++
    counts.set(iata, airport)
  }
  return [...counts.values()].toSorted(
    (a, b) => b.count - a.count || a.iata.localeCompare(b.iata)
  )
}

/** One year's totals, for the passport. */
function passportYear(year: string, flights: Array<FlightRow>): PassportYear {
  const ends = flights.flatMap(({ from, to, fromCode, toCode }) => [
    { iata: from, code: fromCode },
    { iata: to, code: toCode },
  ])
  const airports = airportCounts(ends)
  const main = airports[0]

  // Either direction is the same route, as on the map of every flight
  const routes = new Map<string, Flights["routes"][number]>()
  for (const { from, to, fromCode, toCode, distance } of flights) {
    const [a, b] = [from, to].toSorted()
    const type =
      (distance ?? 0) >= LONG_HAUL_KM
        ? "longHaul"
        : fromCode === toCode
          ? "domestic"
          : "international"
    const route = routes.get(`${a}-${b}`) ?? { from: a, to: b, count: 0, type }
    route.count++
    if (type === "longHaul") route.type = type
    routes.set(`${a}-${b}`, route)
  }

  return {
    year,
    flights: flights.length,
    distanceKm: Math.round(
      flights.reduce((sum, { distance }) => sum + (distance ?? 0), 0)
    ),
    minutes: Math.round(
      flights.reduce((sum, { seconds }) => sum + (seconds ?? 0), 0) / 60
    ),
    airports,
    airlines: tally(flights.map(({ airline }) => airline)),
    // Either end, as in the totals, most flights first
    countries: tally(ends.map(({ code }) => code)).map(({ label }) => label),
    mainAirport: main
      ? {
          ...main,
          destinations: airportCounts(
            flights.flatMap(({ from, to, fromCode, toCode }) =>
              from === main.iata
                ? [{ iata: to, code: toCode }]
                : to === main.iata
                  ? [{ iata: from, code: fromCode }]
                  : []
            )
          ),
        }
      : null,
    routes: [...routes.values()].toSorted(
      (a, b) => b.count - a.count || a.from.localeCompare(b.from)
    ),
  }
}

/** The details for /stats/flights, aggregated here so no dates leave the Mac. */
function readDetails(db: DatabaseSync, params: { owner: string }) {
  const flights = db
    .prepare(
      `SELECT f.departs AS departs, f.distance AS distance,
         f.seconds AS seconds, f.aircraft AS aircraft,
         f.manufacturer AS manufacturer, f.delay AS delay,
         dep.timeZoneIdentifier AS zone, dep.iata AS "from", arr.iata AS "to",
         dep.city AS fromCity, arr.city AS toCity,
         UPPER(dep.countryCode) AS fromCode, UPPER(arr.countryCode) AS toCode,
         al.name AS airline,
         al.alliance AS alliance
       ${FLOWN}`
    )
    .all(params) as Array<{
    departs: number
    distance: number | null
    seconds: number | null
    aircraft: string | null
    manufacturer: string | null
    delay: number | null
    zone: string | null
    from: string
    to: string
    fromCity: string
    toCity: string
    fromCode: string
    toCode: string
    airline: string
    alliance: string | null
  }>
  const times = flights.map(({ departs, zone }) => localTime(departs, zone))
  // Every year from the first to the last, so one without flights shows as such
  const yearNumbers = times.map(({ year }) => Number(year))
  const years = tally(
    times.map(({ year }) => year),
    flights.length
      ? Array.from(
          {
            length: Math.max(...yearNumbers) - Math.min(...yearNumbers) + 1,
          },
          (_, index) => String(Math.min(...yearNumbers) + index)
        )
      : []
  )

  const distanceByYear = years.map(({ label }) => ({
    label,
    count: Math.round(
      flights.reduce(
        (sum, { distance }, index) =>
          times[index].year === label ? sum + (distance ?? 0) : sum,
        0
      )
    ),
  }))

  const distanceLabels = DISTANCE_BUCKETS.map((start, index) => {
    const end = DISTANCE_BUCKETS[index + 1]
    return end
      ? `${kilometres.format(start)}–${kilometres.format(end)}`
      : `${kilometres.format(start)}+`
  })
  const distances = tally(
    flights.map(({ distance }) => {
      const index = DISTANCE_BUCKETS.findLastIndex(
        (start) => (distance ?? 0) >= start
      )
      return distanceLabels[index]
    }),
    distanceLabels
  )

  // Seconds late leaving the gate, where Flighty knows when it did
  const delays = flights.flatMap(({ delay }) => (delay === null ? [] : [delay]))
  const delayBucket = (seconds: number) => {
    const minutes = seconds / 60
    if (minutes < 0) return DELAY_BUCKETS[0]
    if (minutes < 15) return DELAY_BUCKETS[1]
    if (minutes < 30) return DELAY_BUCKETS[2]
    if (minutes < 60) return DELAY_BUCKETS[3]
    return DELAY_BUCKETS[4]
  }

  // Longest and shortest by distance, with where from and to but not when
  const byDistance = flights
    .filter(({ distance }) => distance)
    .toSorted((a, b) => (b.distance ?? 0) - (a.distance ?? 0))
  const extreme = (
    flight: (typeof flights)[number] | undefined
  ): Extreme | null =>
    flight
      ? {
          route: `${flight.fromCity} → ${flight.toCity}`,
          distanceKm: Math.round(flight.distance ?? 0),
          minutes: Math.round((flight.seconds ?? 0) / 60),
        }
      : null

  const passport = years.map(({ label }) =>
    passportYear(
      label,
      flights.filter((_, index) => times[index].year === label)
    )
  )

  return {
    passport,
    years,
    distanceByYear,
    months: tally(
      times.map(({ month }) => month),
      MONTHS
    ),
    weekdays: tally(
      times.map(({ weekday }) => weekday),
      WEEKDAYS
    ),
    hours: tally(
      times.map(({ hour }) => hour),
      Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"))
    ),
    distances,
    delays: tally(delays.map(delayBucket), DELAY_BUCKETS),
    averageDelay: delays.length
      ? Math.round(
          delays.reduce((sum, seconds) => sum + seconds, 0) / delays.length / 60
        )
      : null,
    aircraft: tally(
      known(flights.map(({ aircraft }) => aircraft)),
      undefined,
      TOP_DETAILS
    ),
    manufacturers: tally(
      known(flights.map(({ manufacturer }) => manufacturer)),
      undefined,
      TOP_DETAILS
    ),
    alliances: tally(flights.map(({ alliance }) => alliance || "None")),
    airlines: tally(
      flights.map(({ airline }) => airline),
      undefined,
      TOP_DETAILS
    ),
    airports: tally(
      flights.flatMap(({ from, to, fromCity, toCity }) => [
        `${from} · ${fromCity}`,
        `${to} · ${toCity}`,
      ]),
      undefined,
      TOP_DETAILS
    ),
    longest: extreme(byDistance[0]),
    shortest: extreme(byDistance.at(-1)),
  } satisfies FlightDetails
}
