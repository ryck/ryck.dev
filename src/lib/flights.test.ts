import { describe, expect, it } from "vitest"
import { parseFlights } from "@/lib/flights"

// Shaped like what `pnpm flights:push` sends, with made-up numbers
const body = {
  flights: 12,
  distanceKm: 18_400,
  hours: 31,
  airports: 6,
  airlines: 3,
  countries: 4,
  domestic: 2,
  international: 10,
  longHaul: 1,
  since: 2019,
  topRoutes: [{ route: "LHR ⇄ MAD", count: 5 }],
  topAirlines: [{ name: "Iberia", count: 7 }],
  topAirports: [{ iata: "LHR", city: "London", count: 8 }],
  countryVisits: [{ code: "ES", name: "Spain", count: 6 }],
  routes: [{ from: "LHR", to: "MAD", count: 5, type: "international" }],
  airportLocations: [
    {
      iata: "LHR",
      city: "London",
      code: "GB",
      longitude: -0.45,
      latitude: 51.47,
    },
    {
      iata: "MAD",
      city: "Madrid",
      code: "ES",
      longitude: -3.57,
      latitude: 40.47,
    },
  ],
}

describe("parseFlights", () => {
  it("keeps the totals and top lists", () => {
    expect(parseFlights(body)).toEqual(body)
  })

  it("drops fields it doesn't know", () => {
    const parsed = parseFlights({
      ...body,
      pnr: "ABC123",
      topRoutes: [{ route: "LHR ⇄ MAD", count: 5, seat: "12A" }],
    })
    expect(parsed).not.toHaveProperty("pnr")
    expect(parsed?.topRoutes).toEqual([{ route: "LHR ⇄ MAD", count: 5 }])
  })

  it("keeps the details, and only their known fields", () => {
    const details = {
      passport: [
        {
          year: "2019",
          flights: 12,
          distanceKm: 18_400,
          minutes: 1860,
          airports: [{ iata: "LHR", code: "GB", count: 8 }],
          airlines: [{ label: "Iberia", count: 12 }],
          countries: ["GB", "ES"],
          mainAirport: {
            iata: "LHR",
            code: "GB",
            count: 8,
            destinations: [{ iata: "MAD", code: "ES", count: 5 }],
          },
          routes: [{ from: "LHR", to: "MAD", count: 5, type: "international" }],
        },
      ],
      years: [{ label: "2019", count: 12 }],
      distanceByYear: [{ label: "2019", count: 18_400 }],
      months: [{ label: "Jan", count: 12 }],
      weekdays: [{ label: "Mon", count: 12 }],
      hours: [{ label: "09", count: 12 }],
      distances: [{ label: "0–500", count: 12 }],
      delays: [{ label: "On time", count: 12 }],
      averageDelay: -3,
      aircraft: [{ label: "Airbus A320", count: 12 }],
      manufacturers: [{ label: "Airbus", count: 12 }],
      alliances: [{ label: "None", count: 12 }],
      airlines: [{ label: "Iberia", count: 12 }],
      airports: [{ label: "LHR · London", count: 12 }],
      longest: { route: "London → Madrid", distanceKm: 1264, minutes: 140 },
      shortest: null,
    }
    expect(parseFlights({ ...body, details })?.details).toEqual(details)
    expect(
      parseFlights({
        ...body,
        details: { ...details, longest: { ...details.longest, date: "x" } },
      })?.details?.longest
    ).toEqual(details.longest)
    expect(parseFlights({ ...body, details: { ...details, years: 1 } })).toBe(
      null
    )
    expect(
      parseFlights({
        ...body,
        details: {
          ...details,
          passport: [{ ...details.passport[0], countries: [1] }],
        },
      })
    ).toBe(null)
  })

  it("accepts no first year", () => {
    expect(parseFlights({ ...body, since: null })?.since).toBeNull()
  })

  it.each([
    ["not an object", "nope"],
    ["a missing total", { ...body, hours: undefined }],
    ["a negative total", { ...body, flights: -1 }],
    ["a list that isn't one", { ...body, topAirlines: {} }],
    ["a row without a count", { ...body, topRoutes: [{ route: "LHR ⇄ MAD" }] }],
    ["no countries", { ...body, countryVisits: undefined }],
    ["no routes", { ...body, routes: undefined }],
    [
      "a route of no known type",
      {
        ...body,
        routes: [{ from: "LHR", to: "MAD", count: 5, type: "space" }],
      },
    ],
    [
      "an airport off the map",
      {
        ...body,
        airportLocations: [
          {
            iata: "LHR",
            city: "London",
            code: "GB",
            longitude: -0.45,
            latitude: 151,
          },
        ],
      },
    ],
  ])("rejects %s", (_, value) => {
    expect(parseFlights(value)).toBeNull()
  })
})
