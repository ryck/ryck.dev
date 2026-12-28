import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { shareFor } from "@/lib/cache"

export type NowWatching = {
  title: string
  /** The episode for a show, the year and director for a film. */
  details: string
  poster: string | null
  /** How long it is, like "1h 44m". */
  runtime: string | null
  /** How far in, from 0 to 1. */
  progress: number
  /** Its TMDB page, the show's TVDB page for an episode, or else IMDb's page or search. */
  url: string
}

// The Plex account whose sessions count; family and friends share the server.
// History only knows its ID
const PLEX_USER = "ryck"
const PLEX_ACCOUNT_ID = 1
// The poster shows at 44×66px; twice that stays sharp on retina screens
const POSTER_WIDTH = 88
const POSTER_HEIGHT = 132

type Session = {
  type: string
  title: string
  grandparentTitle?: string
  parentIndex?: number
  index?: number
  year?: number
  /** The release date, YYYY-MM-DD; history has this rather than the year. */
  originallyAvailableAt?: string
  /** Where its full details are, like "/library/metadata/4474". */
  key?: string
  /** Its ID on the server, like "4474" */
  ratingKey?: string
  /** Where the show's details are, for an episode. */
  grandparentKey?: string
  /** IDs on other sites, like "imdb://tt5884052"; with includeGuids only. */
  Guid?: Array<{ id: string }>
  /** When it was watched, in seconds; history only. */
  viewedAt?: number
  thumb?: string
  grandparentThumb?: string
  duration?: number
  viewOffset?: number
  Director?: Array<{ tag: string }>
  Player?: { state: string }
  User?: { title: string }
}

async function plex(path: string) {
  const { PLEX_URL: url, PLEX_TOKEN: token } = process.env
  if (!url || !token) {
    console.warn("Plex: missing PLEX_URL or PLEX_TOKEN")
    return null
  }
  return fetch(`${url}${path}`, {
    headers: { Accept: "application/json", "X-Plex-Token": token },
    // The server is at home; don't let a slow connection hold up the answer
    signal: AbortSignal.timeout(5000),
  })
}

/**
 * The poster as a data URL, so the browser never sees the Plex token an image
 * URL would need.
 */
async function getPoster(
  thumb: string,
  width = POSTER_WIDTH,
  height = POSTER_HEIGHT
) {
  const query = new URLSearchParams({
    url: thumb,
    width: String(width),
    height: String(height),
    minSize: "1",
  })
  const response = await plex(`/photo/:/transcode?${query}`)
  if (!response?.ok) return null
  const type = response.headers.get("Content-Type") ?? "image/jpeg"
  const bytes = Buffer.from(await response.arrayBuffer())
  return `data:${type};base64,${bytes.toString("base64")}`
}

/** Its full details from the library, with its IDs on other sites. */
async function getMetadata(key: string) {
  const response = await plex(`${key}?includeGuids=1`)
  if (!response?.ok) return undefined
  const data = (await response.json()) as {
    MediaContainer: { Metadata?: Array<Session> }
  }
  return data.MediaContainer.Metadata?.[0]
}

// Where an ID on each site has its page, best first: TMDB for films, TVDB for
// shows, and IMDb, which has both, when Plex doesn't know the other
const pages = {
  movie: {
    tmdb: (id: string) => `https://www.themoviedb.org/movie/${id}`,
    imdb: (id: string) => `https://www.imdb.com/title/${id}/`,
  },
  show: {
    tvdb: (id: string) => `https://thetvdb.com/dereferrer/series/${id}`,
    imdb: (id: string) => `https://www.imdb.com/title/${id}/`,
  },
}

/** Its page on TMDB, or the show's on TVDB for an episode, as the card is named after it. */
async function pageUrl(item: Session) {
  const episode = item.type === "episode"
  const guids = episode
    ? item.grandparentKey && (await getMetadata(item.grandparentKey))?.Guid
    : (item.Guid ?? (item.key && (await getMetadata(item.key))?.Guid))
  if (!guids) return null
  for (const [site, page] of Object.entries(
    pages[episode ? "show" : "movie"]
  )) {
    const guid = guids.find(({ id }) => id.startsWith(`${site}://`))
    if (guid) return page(guid.id.slice(site.length + 3))
  }
  return null
}

function describe(session: Session) {
  if (session.type === "episode") {
    const episode = [
      session.parentIndex !== undefined && `S${session.parentIndex}`,
      session.index !== undefined && `E${session.index}`,
    ]
      .filter(Boolean)
      .join(" ")
    return {
      title: session.grandparentTitle ?? session.title,
      details: [episode, session.title].filter(Boolean).join(" · "),
      thumb: session.grandparentThumb ?? session.thumb,
    }
  }
  return {
    title: session.title,
    details: [
      session.year ?? session.originallyAvailableAt?.slice(0, 4),
      session.Director?.[0]?.tag,
    ]
      .filter(Boolean)
      .join(" · "),
    thumb: session.thumb,
  }
}

// Music plays on Spotify, so only films and shows count
const isVideo = (item: Session) =>
  item.type === "movie" || item.type === "episode"

/** A length in milliseconds as "1h 44m", or "52m" under an hour. */
function runtime(ms: number) {
  const minutes = Math.round(ms / 60_000)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

async function toWatching(session: Session): Promise<NowWatching> {
  const { title, details, thumb } = describe(session)
  const [poster, url] = await Promise.all([
    thumb ? getPoster(thumb).catch(() => null) : null,
    pageUrl(session).catch(() => null),
  ])
  return {
    title,
    details,
    poster,
    url: url ?? `https://www.imdb.com/find/?q=${encodeURIComponent(title)}`,
    runtime: session.duration ? runtime(session.duration) : null,
    progress:
      session.duration && session.viewOffset
        ? Math.min(session.viewOffset / session.duration, 1)
        : 0,
  }
}

async function currentSession() {
  const response = await plex("/status/sessions")
  if (!response?.ok) return null
  const data = (await response.json()) as {
    MediaContainer: { Metadata?: Array<Session> }
  }
  return (
    data.MediaContainer.Metadata?.find(
      (item) =>
        item.Player?.state === "playing" &&
        item.User?.title === PLEX_USER &&
        isVideo(item)
    ) ?? null
  )
}

/** A film or episode, and when it was watched; null while it's still playing. */
export type Watching = NowWatching & { watchedAt: string | null }

/**
 * The film or episode playing on Plex right now, or else the last one
 * watched, or null when Plex can't be reached.
 */
export const fetchWatching = createServerOnlyFn(
  async (): Promise<Watching | null> => {
    try {
      const session = await currentSession()
      if (session) return { ...(await toWatching(session)), watchedAt: null }

      const query = new URLSearchParams({
        sort: "viewedAt:desc",
        accountID: String(PLEX_ACCOUNT_ID),
        "X-Plex-Container-Start": "0",
        "X-Plex-Container-Size": "10",
      })
      const response = await plex(`/status/sessions/history/all?${query}`)
      if (!response?.ok) return null
      const data = (await response.json()) as {
        MediaContainer: { Metadata?: Array<Session> }
      }
      const last = data.MediaContainer.Metadata?.find(isVideo)
      if (!last?.viewedAt) return null
      // History leaves out the length and director; the library has them
      const full = last.key ? await getMetadata(last.key) : undefined
      return {
        ...(await toWatching({ ...last, ...full })),
        // It was finished, or as far as it got isn't in the history
        progress: 1,
        watchedAt: new Date(last.viewedAt * 1000).toISOString(),
      }
    } catch {
      return null
    }
  }
)

/** fetchWatching, for the page; /api/me calls it directly. */
export const getWatching = createServerFn({ method: "GET" }).handler(
  // Shared between visitors for a few seconds
  shareFor(15, () => fetchWatching())
)

/** A label and how many. */
export type PlexTally = { label: string; count: number }

/** A film or show as the top 10s show it. */
export type PlexTitle = {
  key: string
  title: string
  details: string
  poster: string | null
  url: string
  /** When it was watched, for the recent ones */
  watchedAt?: string
}

/** Everything the library and its history know about what I've watched. */
export type PlexStats = {
  /** When the history starts, as an ISO date; the library's counts go back further */
  since: string | null
  films: number
  /** Every time a film was watched, rewatches included */
  filmPlays: number
  filmHours: number
  filmsInLibrary: number
  /** In minutes */
  averageFilm: number
  episodes: number
  shows: number
  showsFinished: number
  /** Episodes watched times each show's usual episode length, so about */
  showHours: number
  filmDecades: Array<PlexTally>
  filmLengths: Array<PlexTally>
  filmGenres: Array<PlexTally>
  filmCountries: Array<PlexTally>
  directors: Array<PlexTally>
  /** By episodes watched */
  showGenres: Array<PlexTally>
  recentFilms: Array<PlexTitle>
  /** Most times watched, then most recently; with big posters */
  topFilms: Array<PlexTitle>
  /** Most episodes watched; with big posters */
  topShows: Array<PlexTitle>
  almostFinished: Array<{ title: string; progress: number }>
  months: Array<PlexTally>
  weekdays: Array<PlexTally>
  hours: Array<PlexTally>
  recent: Array<PlexTitle>
}

type LibraryItem = Session & {
  viewCount?: number
  lastViewedAt?: number
  leafCount?: number
  viewedLeafCount?: number
  Genre?: Array<{ tag: string }>
  Country?: Array<{ tag: string }>
}

const TOP = 10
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
// Films by length, each from its number of minutes to the next
const LENGTHS = [0, 90, 120, 150]

async function getJson<T>(path: string) {
  const response = await plex(path)
  if (!response?.ok)
    throw new Error(`Plex: ${path} answered ${response?.status}`)
  return ((await response.json()) as { MediaContainer: T }).MediaContainer
}

/** Every film or show in the libraries of that type, with their IDs on other sites. */
async function library(type: "movie" | "show") {
  const { Directory } = await getJson<{
    Directory: Array<{ key: string; type: string }>
  }>("/library/sections")
  const sections = Directory.filter((section) => section.type === type)
  const lists = await Promise.all(
    sections.map((section) =>
      getJson<{ Metadata?: Array<LibraryItem> }>(
        `/library/sections/${section.key}/all?type=${type === "movie" ? 1 : 2}&includeGuids=1`
      )
    )
  )
  return lists.flatMap(({ Metadata }) => Metadata ?? [])
}

/** Counts by label, most first, or in the order of `labels`. */
function tally(values: Array<string>, labels?: Array<string>) {
  const counts = new Map<string, number>(labels?.map((label) => [label, 0]))
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  const rows = [...counts].map(([label, count]) => ({ label, count }))
  return labels
    ? rows
    : rows
        .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .slice(0, TOP)
}

/** Its page from the IDs Plex has, best site first, or else an IMDb search. */
function pageFrom(item: LibraryItem, kind: "movie" | "show") {
  for (const [site, page] of Object.entries(pages[kind])) {
    const guid = item.Guid?.find(({ id }) => id.startsWith(`${site}://`))
    if (guid) return page(guid.id.slice(site.length + 3))
  }
  return `https://www.imdb.com/find/?q=${encodeURIComponent(item.title)}`
}

// The most watched show their posters at about 80×120px; twice that for retina
const BIG_POSTER = [160, 240] as const

async function toTitle(
  item: LibraryItem,
  kind: "movie" | "show",
  details: string,
  size?: typeof BIG_POSTER
): Promise<PlexTitle> {
  return {
    key: item.ratingKey ?? item.title,
    title: item.title,
    details,
    poster: item.thumb
      ? await getPoster(item.thumb, ...(size ?? [])).catch(() => null)
      : null,
    url: pageFrom(item, kind),
  }
}

// In London time, so the server and the browser agree
const londonParts = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "numeric",
  weekday: "short",
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/London",
})
function london(seconds: number) {
  const parts = londonParts.formatToParts(new Date(seconds * 1000))
  const part = (type: string) =>
    parts.find((each) => each.type === type)?.value ?? ""
  return {
    month: `${MONTHS[Number(part("month")) - 1]} ’${part("year").slice(2)}`,
    monthIndex: Number(part("year")) * 12 + Number(part("month")) - 1,
    weekday: part("weekday"),
    hour: part("hour"),
  }
}

const tags = (items: Array<{ tag: string }> | undefined) =>
  (items ?? []).map(({ tag }) => tag)

/** Everything for /stats/watch, or null when Plex can't be reached. */
export const getPlexStats = createServerFn({ method: "GET" }).handler(
  shareFor(3600, async (): Promise<PlexStats | null> => {
    try {
      const query = new URLSearchParams({
        sort: "viewedAt:desc",
        accountID: String(PLEX_ACCOUNT_ID),
        "X-Plex-Container-Start": "0",
        "X-Plex-Container-Size": "2000",
      })
      const [films, shows, history] = await Promise.all([
        library("movie"),
        library("show"),
        getJson<{ Metadata?: Array<Session> }>(
          `/status/sessions/history/all?${query}`
        ),
      ])

      const watched = films.filter(({ viewCount }) => viewCount)
      const started = shows.filter(({ viewedLeafCount }) => viewedLeafCount)
      const filmPlays = watched.reduce((sum, film) => sum + film.viewCount!, 0)
      const filmMinutes = watched.reduce(
        (sum, film) => sum + ((film.duration ?? 0) * film.viewCount!) / 60_000,
        0
      )
      const showMinutes = started.reduce(
        (sum, show) =>
          sum + ((show.duration ?? 0) * show.viewedLeafCount!) / 60_000,
        0
      )
      const lengthLabels = LENGTHS.map((start, index) =>
        LENGTHS[index + 1] ? `${start}–${LENGTHS[index + 1]}` : `${start}+`
      )

      const plays = (history.Metadata ?? []).filter(
        (item) => isVideo(item) && item.viewedAt
      )
      const times = plays.map(({ viewedAt }) => london(viewedAt!))
      // Every month from the first in the history to now, so a quiet one shows
      const first = Math.min(...times.map(({ monthIndex }) => monthIndex))
      const last = Math.max(...times.map(({ monthIndex }) => monthIndex))
      const monthLabels = plays.length
        ? Array.from({ length: last - first + 1 }, (_, index) => {
            const month = first + index
            return `${MONTHS[month % 12]} ’${String(Math.floor(month / 12)).slice(2)}`
          })
        : []

      const byLastWatched = watched.toSorted(
        (a, b) => (b.lastViewedAt ?? 0) - (a.lastViewedAt ?? 0)
      )
      const byPlays = watched.toSorted(
        (a, b) =>
          b.viewCount! - a.viewCount! ||
          (b.lastViewedAt ?? 0) - (a.lastViewedAt ?? 0)
      )
      const byEpisodes = started.toSorted(
        (a, b) => b.viewedLeafCount! - a.viewedLeafCount!
      )
      const year = (item: LibraryItem) =>
        item.year ?? Number(item.originallyAvailableAt?.slice(0, 4))

      const [recentFilms, topFilms, topShows, recent] = await Promise.all([
        Promise.all(
          byLastWatched.slice(0, TOP).map((film) =>
            toTitle(
              film,
              "movie",
              [year(film), film.Director?.[0]?.tag].filter(Boolean).join(" · ")
            ).then((title) => ({
              ...title,
              watchedAt: film.lastViewedAt
                ? new Date(film.lastViewedAt * 1000).toISOString()
                : undefined,
            }))
          )
        ),
        Promise.all(
          byPlays
            .slice(0, TOP)
            .map((film) =>
              toTitle(
                film,
                "movie",
                film.viewCount! > 1
                  ? `${film.viewCount} times`
                  : String(year(film) || ""),
                BIG_POSTER
              )
            )
        ),
        Promise.all(
          byEpisodes
            .slice(0, TOP)
            .map((show) =>
              toTitle(
                show,
                "show",
                `${show.viewedLeafCount} episodes`,
                BIG_POSTER
              )
            )
        ),
        Promise.all(
          plays.slice(0, TOP).map(async (play) => {
            const watching = await toWatching(play)
            return {
              key: `${play.ratingKey}-${play.viewedAt}`,
              title: watching.title,
              details: watching.details,
              poster: watching.poster,
              url: watching.url,
              watchedAt: new Date(play.viewedAt! * 1000).toISOString(),
            }
          })
        ),
      ])

      return {
        since: plays.length
          ? new Date(plays.at(-1)!.viewedAt! * 1000).toISOString()
          : null,
        films: watched.length,
        filmPlays,
        filmHours: Math.round(filmMinutes / 60),
        filmsInLibrary: films.length,
        averageFilm: watched.length
          ? Math.round(
              watched.reduce(
                (sum, film) => sum + (film.duration ?? 0) / 60_000,
                0
              ) / watched.length
            )
          : 0,
        episodes: started.reduce((sum, show) => sum + show.viewedLeafCount!, 0),
        shows: started.length,
        showsFinished: started.filter(
          (show) => show.viewedLeafCount! >= (show.leafCount ?? Infinity)
        ).length,
        showHours: Math.round(showMinutes / 60),
        filmDecades: tally(
          watched
            .filter(year)
            .map((film) => `${Math.floor(year(film) / 10) * 10}s`)
        ).toSorted((a, b) => a.label.localeCompare(b.label)),
        filmLengths: tally(
          watched.map((film) => {
            const minutes = (film.duration ?? 0) / 60_000
            return lengthLabels[
              LENGTHS.findLastIndex((start) => minutes >= start)
            ]
          }),
          lengthLabels
        ),
        filmGenres: tally(watched.flatMap((film) => tags(film.Genre))),
        filmCountries: tally(watched.flatMap((film) => tags(film.Country))),
        directors: tally(watched.flatMap((film) => tags(film.Director))),
        // Each episode watched counts for each of its show's genres
        showGenres: (() => {
          const counts = new Map<string, number>()
          for (const show of started) {
            for (const genre of tags(show.Genre)) {
              counts.set(
                genre,
                (counts.get(genre) ?? 0) + show.viewedLeafCount!
              )
            }
          }
          return [...counts]
            .map(([label, count]) => ({ label, count }))
            .toSorted(
              (a, b) => b.count - a.count || a.label.localeCompare(b.label)
            )
            .slice(0, TOP)
        })(),
        recentFilms,
        topFilms,
        topShows,
        almostFinished: started
          .filter((show) => show.viewedLeafCount! < (show.leafCount ?? 0))
          .map((show) => ({
            title: show.title,
            progress: Math.floor(
              (show.viewedLeafCount! / show.leafCount!) * 100
            ),
          }))
          .toSorted((a, b) => b.progress - a.progress)
          .slice(0, 5),
        months: tally(
          times.map(({ month }) => month),
          monthLabels
        ),
        weekdays: tally(
          times.map(({ weekday }) => weekday),
          WEEKDAYS
        ),
        hours: tally(
          times.map(({ hour }) => hour),
          Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"))
        ),
        recent,
      }
    } catch (error) {
      console.error("Plex: couldn't read the stats", error)
      return null
    }
  })
)
