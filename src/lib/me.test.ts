import { describe, expect, it } from "vitest"
import type { CarStats } from "@/lib/car"
import type { FlightStats } from "@/lib/flights"
import type { HealthToday } from "@/lib/health"
import { buildMe } from "@/lib/me"
import type { MeSources } from "@/lib/me"
import type { SpotifyStats } from "@/lib/spotify"

const nothing: MeSources = {
  listening: null,
  reading: null,
  watching: null,
  playing: null,
  health: null,
  flights: null,
  car: null,
  books: null,
  games: null,
  github: null,
  music: null,
}

const winter = new Date("2026-12-29T18:04:05Z")

describe("buildMe", () => {
  it("has the profile even when every source is missing", () => {
    const me = buildMe(nothing, winter)
    expect(me).toMatchObject({
      name: "Ricardo Gonzalez",
      location: "London, UK",
      timeZone: "Europe/London",
      birthDate: "1979-10-15",
      bloodType: "A-",
      contact: {
        email: "info@ryck.dev",
        website: "https://ryck.dev",
        cv: "https://cv.ryck.dev",
      },
      links: {
        GitHub: "https://github.ryck.dev",
        X: "https://x.ryck.dev",
        "Last.fm": "https://lastfm.ryck.dev",
      },
      now: { listening: null, reading: null, watching: null, playing: null },
      updatedAt: "2026-12-29T18:04:05.000Z",
    })
    expect(me.work).not.toBeNull()
    expect(Object.values(me.stats).every((stat) => stat === null)).toBe(true)
  })

  it("leaves email and the feed out of the links", () => {
    const { links } = buildMe(nothing, winter)
    expect(
      Object.values(links).every((href) => href.startsWith("https://"))
    ).toBe(true)
    expect(links).not.toHaveProperty("Email")
    expect(links).not.toHaveProperty("RSS")
  })

  it("counts the age up on the birthday, not before", () => {
    const eve = buildMe(nothing, new Date("2026-10-14T12:00:00Z"))
    const day = buildMe(nothing, new Date("2026-10-15T12:00:00Z"))
    expect(eve.age).toEqual({ years: 46, daysToBirthday: 1 })
    expect(day.age).toEqual({ years: 47, daysToBirthday: 0 })
  })

  it("gives London's time with its offset, winter and summer", () => {
    expect(buildMe(nothing, winter).localTime).toBe("2026-12-29T18:04:05+00:00")
    expect(buildMe(nothing, new Date("2026-07-01T09:00:00Z")).localTime).toBe(
      "2026-07-01T10:00:00+01:00"
    )
  })

  it("shares today's health only once the phone has sent numbers", () => {
    const today: HealthToday = {
      date: "2026-12-29",
      updatedAt: "2026-12-29T17:00:00Z",
      metrics: { steps: 8432 },
      sleep: null,
    } as HealthToday
    expect(buildMe({ ...nothing, health: today }, winter).stats.health).toEqual(
      {
        date: "2026-12-29",
        steps: 8432,
      }
    )
    const empty = { ...today, metrics: {} }
    expect(
      buildMe({ ...nothing, health: empty }, winter).stats.health
    ).toBeNull()
  })

  it("leaves out Plex's inlined poster", () => {
    const watching = {
      title: "Pokémon: Detective Pikachu",
      details: "2019 · Rob Letterman",
      poster: "data:image/jpeg;base64,AAAA",
      runtime: "1h 44m",
      progress: 1,
      url: "https://www.themoviedb.org/movie/447404",
      watchedAt: "2026-12-05T22:03:38.000Z",
    }
    const me = buildMe({ ...nothing, watching }, winter)
    expect(me.now.watching).not.toHaveProperty("poster")
    expect(me.now.watching).not.toHaveProperty("watchedAt")
    expect(me.now.watching).toMatchObject({ title: watching.title })
  })

  it("leaves out when things were played, watched or read", () => {
    const listening = {
      title: "Run Away With Me",
      artists: "Carly Rae Jepsen",
      album: "Emotion",
      albumArt: null,
      url: "https://open.spotify.com/track/1",
      progressMs: 1000,
      durationMs: 2000,
      playedAt: "2026-12-29T10:00:00Z",
    }
    const reading = {
      title: "Killing Floor",
      author: "Lee Child",
      series: "Jack Reacher #1",
      cover: null,
      url: "https://hardcover.app/books/killing-floor",
      page: 217,
      pages: 532,
      progress: 0.4,
      readAt: "2026-12-13T21:20:48Z",
      finishedAt: null,
    }
    const playing = {
      title: "Grand Theft Auto VI",
      details: "PS5 · 87h 22m played",
      cover: null,
      url: "https://store.playstation.com/concept/1",
      playedAt: "2026-12-18T16:06:55Z",
    }
    const { now } = buildMe({ ...nothing, listening, reading, playing }, winter)
    for (const card of [now.listening, now.reading, now.playing]) {
      for (const time of ["playedAt", "watchedAt", "readAt", "finishedAt"]) {
        expect(card).not.toHaveProperty(time)
      }
    }
    expect(now.listening).toMatchObject({ title: "Run Away With Me" })
    expect(now.reading).toMatchObject({ page: 217, pages: 532 })
    expect(now.playing).toMatchObject({ title: "Grand Theft Auto VI" })
  })

  it("keeps only the headline totals from the stats", () => {
    const flights = {
      flights: 120,
      distanceKm: 250_000,
      hours: 300,
      airports: 40,
      airlines: 20,
      countries: 18,
      since: 2004,
      routes: [{ from: "LHR", to: "SCQ", count: 30, type: "international" }],
    } as unknown as FlightStats
    const music = {
      top: {
        short_term: {
          artists: [{ name: "Radiohead", url: "https://x", image: null }],
          tracks: [],
        },
      },
      recent: null,
    } as unknown as SpotifyStats
    const car = {
      vehicle: "Volkswagen",
      since: "Jan 2027",
      trips: 2,
      distanceKm: 10.1,
      drivingHours: 0.6,
      hours: [{ label: "14", value: 1 }],
    } as unknown as CarStats
    const { stats } = buildMe({ ...nothing, flights, car, music }, winter)
    expect(stats.flights).toEqual({
      flights: 120,
      distanceKm: 250_000,
      hours: 300,
      airports: 40,
      countries: 18,
      since: 2004,
    })
    expect(stats.car).toEqual({
      vehicle: "Volkswagen Tiguan R-Line (2024)",
      trips: 2,
      distanceKm: 10.1,
      drivingHours: 0.6,
      since: "Jan 2027",
    })
    expect(stats.music).toEqual({
      topArtist: { name: "Radiohead", url: "https://x", image: null },
      topTrack: null,
    })
  })
})
