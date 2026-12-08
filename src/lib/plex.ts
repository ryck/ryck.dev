import { createServerFn } from "@tanstack/react-start"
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
async function getPoster(thumb: string) {
  const query = new URLSearchParams({
    url: thumb,
    width: String(POSTER_WIDTH),
    height: String(POSTER_HEIGHT),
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
export const getWatching = createServerFn({ method: "GET" }).handler(
  // Shared between visitors for a few seconds
  shareFor(15, async (): Promise<Watching | null> => {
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
  })
)
