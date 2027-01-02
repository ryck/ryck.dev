import { car } from "@/content/car"
import { experience, languages, resume } from "@/content/resume"
import { site, socialLinks } from "@/content/site"
import type { CarStats } from "@/lib/car"
import type { FlightStats } from "@/lib/flights"
import type { BookStats, Reading } from "@/lib/hardcover"
import { hasNumbers } from "@/lib/health"
import type { HealthToday } from "@/lib/health"
import { BIRTH_DATE, BLOOD_TYPE, lifeStats } from "@/lib/life"
import type { Watching } from "@/lib/plex"
import type { Game, GamingStats } from "@/lib/psn"
import type { Listening, SpotifyStats } from "@/lib/spotify"
import type { GitHubStats } from "@/lib/stats"

/** What each source gave, or null when it's unset, failed or too slow. */
export type MeSources = {
  listening: Listening | null
  reading: Reading | null
  watching: Watching | null
  playing: Game | null
  health: HealthToday | null
  flights: FlightStats | null
  car: CarStats | null
  books: BookStats | null
  games: GamingStats | null
  github: GitHubStats | null
  music: SpotifyStats | null
}

/** "2026-12-29T18:04:05+00:00": the time in London, with its offset. */
function localTime(now: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "longOffset",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value])
  )
  // "GMT" alone at +00:00, "GMT+01:00" in summer
  const offset = parts.timeZoneName.replace("GMT", "") || "+00:00"
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${offset}`
}

/** When something was played, watched or read: left out of /api/me. */
const TIMES = ["playedAt", "watchedAt", "readAt", "finishedAt"] as const
type Times = (typeof TIMES)[number]

/** A now card without its times. */
function withoutTimes<T extends object>(card: T | null) {
  if (!card) return null
  return Object.fromEntries(
    Object.entries(card).filter(([key]) => !TIMES.includes(key as Times))
  ) as Omit<T, Times>
}

/** Plex's poster is the image itself, inlined: too big for a JSON answer. */
function withoutPoster({ poster: _poster, ...watching }: Watching) {
  return watching
}

/**
 * Everything about me in one object, for /api/me: who I am, from the site's
 * content, and what I'm up to, from the same sources as /now and /stats.
 * The stats are headline totals only; the pages have the rest.
 */
export function buildMe(sources: MeSources, now: Date) {
  const { years, daysToBirthday } = lifeStats(now)
  const current = experience.find((role) => !role.end)
  const topMusic = sources.music?.top.short_term

  return {
    name: site.name,
    title: resume.title,
    about: resume.about,
    location: resume.location,
    timeZone: site.timeZone,
    localTime: localTime(now, site.timeZone),
    birthDate: BIRTH_DATE,
    age: { years, daysToBirthday },
    bloodType: BLOOD_TYPE,
    contact: {
      email: resume.email,
      phone: resume.phone,
      website: site.url,
      // The short links where there are some, as on the site
      cv: resume.pdfShort,
    },
    links: Object.fromEntries(
      socialLinks
        .filter(({ href }) => href.startsWith("https://"))
        .map((link) => [link.label, "short" in link ? link.short : link.href])
    ),
    work: current
      ? { role: current.title, company: current.company, since: current.start }
      : null,
    languages: languages.map(({ name, level }) => ({ name, level })),
    now: {
      listening: withoutTimes(sources.listening),
      reading: withoutTimes(sources.reading),
      watching: withoutTimes(
        sources.watching && withoutPoster(sources.watching)
      ),
      playing: withoutTimes(sources.playing),
    },
    stats: {
      // Only once the phone has sent something today
      health:
        sources.health && hasNumbers(sources.health)
          ? { date: sources.health.date, ...sources.health.metrics }
          : null,
      flights: sources.flights && {
        flights: sources.flights.flights,
        distanceKm: sources.flights.distanceKm,
        hours: sources.flights.hours,
        airports: sources.flights.airports,
        countries: sources.flights.countries,
        since: sources.flights.since,
      },
      // Totals only, as on /stats/car: no trip's times, and never a route
      car: sources.car && {
        vehicle: `${car.name} (${car.year})`,
        trips: sources.car.trips,
        distanceKm: sources.car.distanceKm,
        drivingHours: sources.car.drivingHours,
        since: sources.car.since,
      },
      books: sources.books && {
        read: sources.books.read,
        pages: sources.books.pages,
        authors: sources.books.authors,
        goal: sources.books.goal,
      },
      games: sources.games && {
        hours: sources.games.hours,
        games: sources.games.games,
        trophyLevel: sources.games.trophyLevel,
        trophies: sources.games.trophies,
      },
      github: sources.github && {
        publicRepos: sources.github.publicRepos,
        followers: sources.github.followers,
        stars: sources.github.stars,
        commits: sources.github.commits,
      },
      // The last four weeks, Spotify's shortest range
      music: topMusic
        ? {
            topArtist: topMusic.artists[0] ?? null,
            topTrack: topMusic.tracks[0] ?? null,
          }
        : null,
    },
    updatedAt: now.toISOString(),
  }
}

export type Me = ReturnType<typeof buildMe>
