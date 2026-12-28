import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { shareFor } from "@/lib/cache"

export type NowPlaying = {
  title: string
  artists: string
  album: string
  albumArt: string | null
  url: string
  /** How far in, in milliseconds, when it was asked. */
  progressMs: number
  durationMs: number
}

type CachedToken = { value: string; expiresAt: number }

// Reused while the server instance stays warm, so most requests skip the token refresh
let cachedToken: CachedToken | null = null

async function getAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value
  }

  const {
    SPOTIFY_CLIENT_ID: clientId,
    SPOTIFY_CLIENT_SECRET: clientSecret,
    SPOTIFY_REFRESH_TOKEN: refreshToken,
  } = process.env
  if (!clientId || !clientSecret || !refreshToken) {
    console.warn("Spotify: missing SPOTIFY_* environment variables")
    return null
  }

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  })
  if (!response.ok) {
    // Spotify's error body is just a code and description, e.g. invalid_grant
    console.error(
      `Spotify token refresh failed: ${response.status} ${await response.text()}`
    )
    return null
  }

  const data = (await response.json()) as {
    access_token: string
    expires_in: number
  }
  // Refresh a minute early so a token never expires mid-request
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  }
  return cachedToken.value
}

type CurrentlyPlaying = {
  is_playing: boolean
  progress_ms: number | null
  item: {
    name: string
    duration_ms: number
    artists?: Array<{ name: string }>
    album?: { name: string; images: Array<{ url: string; width: number }> }
    external_urls: { spotify: string }
  } | null
}

async function currentlyPlaying(token: string): Promise<NowPlaying | null> {
  const response = await fetchSpotify(token, "/me/player/currently-playing")
  // 204 means nothing is playing
  if (response.status !== 200) return null

  const data = (await response.json()) as CurrentlyPlaying
  if (!data.is_playing || !data.item) return null

  const images = data.item.album?.images ?? []
  // Spotify lists covers largest first; take the smallest that's still sharp at 44px
  const albumArt =
    images.filter((image) => image.width >= 88).at(-1) ?? images[0]

  return {
    title: data.item.name,
    artists: (data.item.artists ?? []).map(({ name }) => name).join(", "),
    album: data.item.album?.name ?? "",
    albumArt: albumArt?.url ?? null,
    url: data.item.external_urls.spotify,
    progressMs: data.progress_ms ?? 0,
    durationMs: data.item.duration_ms,
  }
}

/** A track, and when it was played; null while it's still playing. */
export type Listening = NowPlaying & { playedAt: string | null }

/**
 * The track playing on Spotify right now, or else the last one played, or
 * null when Spotify isn't connected.
 */
export const fetchListening = createServerOnlyFn(
  async (): Promise<Listening | null> => {
    try {
      const token = await getAccessToken()
      if (!token) return null
      const now = await currentlyPlaying(token)
      if (now) return { ...now, playedAt: null }

      const { items } = await spotify<{
        items: Array<{
          played_at: string
          track: {
            name: string
            artists: Array<{ name: string }>
            album: { name: string; images: Array<SpotifyImage> }
            duration_ms: number
            external_urls: { spotify: string }
          }
        }>
      }>(token, "/me/player/recently-played?limit=1")
      const last = items[0]
      if (!last) return null
      const images = last.track.album.images
      return {
        title: last.track.name,
        artists: last.track.artists.map(({ name }) => name).join(", "),
        album: last.track.album.name,
        albumArt:
          (images.filter((image) => image.width >= 88).at(-1) ?? images[0])
            ?.url ?? null,
        url: last.track.external_urls.spotify,
        progressMs: last.track.duration_ms,
        durationMs: last.track.duration_ms,
        playedAt: last.played_at,
      }
    } catch {
      return null
    }
  }
)

/** fetchListening, for the page; /api/me calls it directly. */
export const getListening = createServerFn({ method: "GET" }).handler(
  // Shared between visitors for a few seconds
  shareFor(15, () => fetchListening())
)

export type SpotifyTopArtist = {
  name: string
  url: string
  image: string | null
}
export type SpotifyTopTrack = {
  title: string
  artists: string
  url: string
  albumArt: string | null
}

/** Spotify's listening periods: roughly 4 weeks, 6 months and about a year. */
export const SPOTIFY_RANGES = [
  "short_term",
  "medium_term",
  "long_term",
] as const
export type SpotifyRange = (typeof SPOTIFY_RANGES)[number]

export type SpotifyRecentTrack = SpotifyTopTrack & { playedAt: string }

export type SpotifyStats = {
  top: Record<
    SpotifyRange,
    { artists: Array<SpotifyTopArtist>; tracks: Array<SpotifyTopTrack> }
  >
  /** Null when the token lacks the user-read-recently-played scope. */
  recent: Array<SpotifyRecentTrack> | null
}

type SpotifyImage = { url: string; width: number }

// Spotify lists images largest first; take the smallest that's still sharp at 32px
const smallImage = (images: Array<SpotifyImage> = []) =>
  (images.filter((image) => image.width >= 64).at(-1) ?? images[0])?.url ?? null

// When Spotify has said to stop for a while (a 429), in milliseconds, so
// nothing asks again before then and keeps the limit going
let blockedUntil = 0

/** A request to Spotify's API, unless it has said to wait. */
async function fetchSpotify(token: string, path: string) {
  if (Date.now() < blockedUntil) {
    throw new Error(
      `Spotify: rate limited until ${new Date(blockedUntil).toISOString()}`
    )
  }
  const response = await fetch(`https://api.spotify.com/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (response.status === 429) {
    // Retry-After is in seconds; a minute if it's missing
    const seconds = Number(response.headers.get("Retry-After")) || 60
    blockedUntil = Date.now() + seconds * 1000
  }
  return response
}

async function spotify<T>(token: string, path: string): Promise<T> {
  const response = await fetchSpotify(token, path)
  if (!response.ok) throw new Error(`Spotify ${path}: ${response.status}`)
  return response.json() as Promise<T>
}

const TOP_LIMIT = 5

async function getTop(token: string, range: SpotifyRange) {
  const query = `time_range=${range}&limit=${TOP_LIMIT}`
  const [artists, tracks] = await Promise.all([
    spotify<{
      items: Array<{
        name: string
        images: Array<SpotifyImage>
        external_urls: { spotify: string }
      }>
    }>(token, `/me/top/artists?${query}`),
    spotify<{
      items: Array<{
        name: string
        artists: Array<{ name: string }>
        album: { images: Array<SpotifyImage> }
        external_urls: { spotify: string }
      }>
    }>(token, `/me/top/tracks?${query}`),
  ])
  return {
    artists: artists.items.map((artist) => ({
      name: artist.name,
      url: artist.external_urls.spotify,
      image: smallImage(artist.images),
    })),
    tracks: tracks.items.map((track) => ({
      title: track.name,
      artists: track.artists.map(({ name }) => name).join(", "),
      url: track.external_urls.spotify,
      albumArt: smallImage(track.album.images),
    })),
  }
}

const RECENT_LIMIT = 5

async function getRecent(token: string) {
  const { items } = await spotify<{
    items: Array<{
      played_at: string
      track: {
        name: string
        artists: Array<{ name: string }>
        album: { images: Array<SpotifyImage> }
        external_urls: { spotify: string }
      }
    }>
  }>(token, "/me/player/recently-played?limit=20")
  // A track on repeat shows once
  return items
    .filter(
      (item, index) =>
        item.track.external_urls.spotify !==
        items[index - 1]?.track.external_urls.spotify
    )
    .slice(0, RECENT_LIMIT)
    .map(({ track, played_at }) => ({
      title: track.name,
      artists: track.artists.map(({ name }) => name).join(", "),
      url: track.external_urls.spotify,
      albumArt: smallImage(track.album.images),
      playedAt: played_at,
    }))
}

/**
 * Top artists and tracks for each listening period, plus the last few tracks
 * played, or null when Spotify isn't connected or the token lacks the
 * user-top-read scope.
 */
export const fetchSpotifyStats = createServerOnlyFn(
  async (): Promise<SpotifyStats | null> => {
    try {
      const token = await getAccessToken()
      if (!token) return null
      const [[short, medium, long], recent] = await Promise.all([
        Promise.all(SPOTIFY_RANGES.map((range) => getTop(token, range))),
        // Older tokens lack this scope; the top lists still show without it
        getRecent(token).catch(() => null),
      ])
      return {
        top: { short_term: short, medium_term: medium, long_term: long },
        recent,
      }
    } catch (error) {
      console.error("Spotify stats unavailable:", error)
      return null
    }
  }
)

/** fetchSpotifyStats, for the page; /api/me calls it directly. */
export const getSpotifyStats = createServerFn({ method: "GET" }).handler(() =>
  fetchSpotifyStats()
)

type SpotifyTrackItem = {
  name: string
  duration_ms: number
  explicit: boolean
  artists: Array<{ name: string }>
  album: {
    id: string
    name: string
    release_date: string
    images: Array<SpotifyImage>
    external_urls: { spotify: string }
  }
  external_urls: { spotify: string }
}

type SpotifyArtistItem = {
  name: string
  images: Array<SpotifyImage>
  external_urls: { spotify: string }
}

type Page<T> = { items: Array<T>; total: number }

export type SpotifyWrapped = {
  /** Different songs and artists in the last 12 months' ranking */
  songs: number
  artists: number
  // The rest are from the top 500 songs (WRAPPED_SONGS)
  albums: number
  /** How long playing every song once would take, in hours */
  hours: number
  /** The share of songs marked explicit, as a percentage */
  explicit: number
  /** The average song's length, in seconds */
  averageLength: number
  oldest: (SpotifyTopTrack & { year: number }) | null
  /** How many songs and artists each listening period ranks */
  periods: Array<{ name: string; songs: number; artists: number }>
  decades: Array<{ decade: string; songs: number }>
  /** Songs by length, a minute at a time */
  lengths: Array<{ minutes: string; songs: number }>
  /** The artists with the most songs in the ranking */
  artistSongs: Array<{ name: string; songs: number }>
  /** The last 50 plays by the hour they started, London time */
  hoursOfDay: Array<{ hour: string; plays: number }>
  topSongs: Array<SpotifyTopTrack>
  topArtists: Array<SpotifyTopArtist>
  topAlbums: Array<{
    name: string
    artists: string
    url: string
    image: string | null
    songs: number
  }>
  /** The last 4 weeks' top songs */
  onRepeat: Array<SpotifyTopTrack>
  /** The last 4 weeks' top songs that aren't in the year's top 100 */
  rising: Array<SpotifyTopTrack>
  recent: Array<SpotifyRecentTrack>
}

// How many rows each of the page's lists shows
const WRAPPED_LIST = 10

// The most Spotify sends in one page
const PAGE_LIMIT = 50

// The songs the charts and averages count: all ~2,800 took ~60 requests,
// enough for Spotify to block the app for half a day
export const WRAPPED_SONGS = 500

/** The top of a ranking, a page at a time, with how long the whole one is. */
async function topPages<T>(token: string, path: string, limit: number) {
  const first = await spotify<Page<T>>(token, `${path}&limit=${PAGE_LIMIT}`)
  const offsets = Array.from(
    { length: Math.ceil(Math.min(first.total, limit) / PAGE_LIMIT) - 1 },
    (_, index) => (index + 1) * PAGE_LIMIT
  )
  // One after another, rather than all at once
  const items = [...first.items]
  for (const offset of offsets) {
    const page = await spotify<Page<T>>(
      token,
      `${path}&limit=${PAGE_LIMIT}&offset=${offset}`
    )
    items.push(...page.items)
  }
  return { items, total: first.total }
}

const topTrack = (track: SpotifyTrackItem): SpotifyTopTrack => ({
  title: track.name,
  artists: track.artists.map(({ name }) => name).join(", "),
  url: track.external_urls.spotify,
  albumArt: smallImage(track.album.images),
})

/** The keys with the highest counts, most first. */
function mostCounted(keys: Array<string>, limit: number) {
  const counts = new Map<string, number>()
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
  return [...counts].toSorted((a, b) => b[1] - a[1]).slice(0, limit)
}

// The hour a play started, in London, like "21"
const londonHour = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/London",
})

// How long a year in music is kept, on the CDN and on the server: 6 hours
const WRAPPED_SECONDS = 6 * 3600

// Kept while the server instance stays warm, like the token
let wrappedCache: { value: SpotifyWrapped; expiresAt: number } | null = null

/**
 * A year in music, Spotify Wrapped style, from Spotify's ranking of the last
 * 12 months: the totals from all of it, the rest from its top 500 songs. Null
 * when Spotify isn't connected or has asked to wait.
 */
export const getSpotifyWrapped = createServerFn({ method: "GET" }).handler(
  // Spotify updates its rankings about once a day
  shareFor(WRAPPED_SECONDS, async (): Promise<SpotifyWrapped | null> => {
    // The CDN's copy doesn't help a new server instance, or the dev server
    if (wrappedCache && wrappedCache.expiresAt > Date.now()) {
      return wrappedCache.value
    }
    try {
      const token = await getAccessToken()
      if (!token) return null
      const top = "/me/top/tracks?time_range="
      const [
        { items: songs, total: songTotal },
        artists,
        short,
        medium,
        shortArtists,
        mediumArtists,
        recent,
      ] = await Promise.all([
        topPages<SpotifyTrackItem>(token, `${top}long_term`, WRAPPED_SONGS),
        spotify<Page<SpotifyArtistItem>>(
          token,
          `/me/top/artists?time_range=long_term&limit=${WRAPPED_LIST}`
        ),
        spotify<Page<SpotifyTrackItem>>(token, `${top}short_term&limit=50`),
        spotify<Page<SpotifyTrackItem>>(token, `${top}medium_term&limit=1`),
        spotify<Page<SpotifyArtistItem>>(
          token,
          "/me/top/artists?time_range=short_term&limit=1"
        ),
        spotify<Page<SpotifyArtistItem>>(
          token,
          "/me/top/artists?time_range=medium_term&limit=1"
        ),
        spotify<{
          items: Array<{ played_at: string; track: SpotifyTrackItem }>
        }>(token, "/me/player/recently-played?limit=50"),
      ])

      // Spotify sends "0000" for a few songs it has no date for
      const dated = songs.filter((song) => song.album.release_date >= "1900")
      const years = dated.map((song) =>
        Number(song.album.release_date.slice(0, 4))
      )
      const firstDecade = Math.floor(Math.min(...years) / 10) * 10
      const lastDecade = Math.floor(Math.max(...years) / 10) * 10
      const oldest = dated.reduce<SpotifyTrackItem | undefined>(
        (found, song) =>
          !found || song.album.release_date < found.album.release_date
            ? song
            : found,
        undefined
      )
      const totalMs = songs.reduce((total, song) => total + song.duration_ms, 0)
      // Songs of six minutes or more share the last bar
      const lengthBars = 7
      const albums = new Map(songs.map((song) => [song.album.id, song]))
      const yearTop = new Set(
        songs.slice(0, 100).map((song) => song.external_urls.spotify)
      )

      const wrapped: SpotifyWrapped = {
        songs: songTotal,
        artists: artists.total,
        albums: albums.size,
        hours: Math.round(totalMs / 3_600_000),
        explicit: Math.round(
          (songs.filter((song) => song.explicit).length / (songs.length || 1)) *
            100
        ),
        averageLength: Math.round(totalMs / (songs.length || 1) / 1000),
        oldest: oldest
          ? {
              ...topTrack(oldest),
              year: Number(oldest.album.release_date.slice(0, 4)),
            }
          : null,
        periods: [
          { name: "4 weeks", songs: short.total, artists: shortArtists.total },
          {
            name: "6 months",
            songs: medium.total,
            artists: mediumArtists.total,
          },
          { name: "12 months", songs: songTotal, artists: artists.total },
        ],
        decades: Array.from(
          { length: (lastDecade - firstDecade) / 10 + 1 },
          (_, index) => {
            const decade = firstDecade + index * 10
            return {
              decade: `${decade}s`,
              songs: years.filter(
                (year) => year >= decade && year < decade + 10
              ).length,
            }
          }
        ),
        lengths: Array.from({ length: lengthBars }, (_, minute) => ({
          minutes: minute === lengthBars - 1 ? `${minute}+` : String(minute),
          songs: songs.filter((song) => {
            const length = Math.floor(song.duration_ms / 60_000)
            return minute === lengthBars - 1
              ? length >= minute
              : length === minute
          }).length,
        })),
        artistSongs: mostCounted(
          songs.flatMap((song) => song.artists.map(({ name }) => name)),
          WRAPPED_LIST
        ).map(([name, count]) => ({ name, songs: count })),
        hoursOfDay: Array.from({ length: 24 }, (_, hour) => {
          const label = String(hour).padStart(2, "0")
          return {
            hour: label,
            plays: recent.items.filter(
              ({ played_at }) =>
                londonHour.format(new Date(played_at)) === label
            ).length,
          }
        }),
        topSongs: songs.slice(0, WRAPPED_LIST).map(topTrack),
        topArtists: artists.items.map((artist) => ({
          name: artist.name,
          url: artist.external_urls.spotify,
          image: smallImage(artist.images),
        })),
        topAlbums: mostCounted(
          songs.map((song) => song.album.id),
          WRAPPED_LIST
        ).flatMap(([id, count]) => {
          const song = albums.get(id)
          return song
            ? [
                {
                  name: song.album.name,
                  artists: song.artists.map(({ name }) => name).join(", "),
                  url: song.album.external_urls.spotify,
                  image: smallImage(song.album.images),
                  songs: count,
                },
              ]
            : []
        }),
        onRepeat: short.items.slice(0, WRAPPED_LIST).map(topTrack),
        rising: short.items
          .filter((song) => !yearTop.has(song.external_urls.spotify))
          .slice(0, WRAPPED_LIST)
          .map(topTrack),
        // A track on repeat shows once
        recent: recent.items
          .filter(
            (item, index) =>
              item.track.external_urls.spotify !==
              recent.items[index - 1]?.track.external_urls.spotify
          )
          .slice(0, WRAPPED_LIST)
          .map(({ track, played_at }) => ({
            ...topTrack(track),
            playedAt: played_at,
          })),
      }
      wrappedCache = {
        value: wrapped,
        expiresAt: Date.now() + WRAPPED_SECONDS * 1000,
      }
      return wrapped
    } catch (error) {
      console.error("Spotify wrapped unavailable:", error)
      return null
    }
  })
)
