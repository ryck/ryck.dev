import type { FlightStats } from "../src/lib/flights"
import type { Reading } from "../src/lib/hardcover"
import type { HealthToday } from "../src/lib/health"
import type { NowWatching } from "../src/lib/plex"
import type { Game, GamingStats, PsnStats } from "../src/lib/psn"
import type {
  NowPlaying,
  SpotifyStats,
  SpotifyWrapped,
} from "../src/lib/spotify"
import type { GitHubStats, NpmStats } from "../src/lib/stats"

// Sample data for stories, shaped like what the site's APIs return. Images
// are local, so stories work offline

const art = "/avatar.jpg"

/** A made-up but stable day-by-day contribution history between two dates. */
function sampleDays(from: string, to: string) {
  const days: Array<{ date: string; count: number }> = []
  for (
    let day = new Date(from), i = 0;
    day <= new Date(to);
    day.setUTCDate(day.getUTCDate() + 1), i++
  ) {
    const weekend = day.getUTCDay() % 6 === 0
    const count = (i * 7919) % 13
    days.push({
      date: day.toISOString().slice(0, 10),
      count: weekend ? count % 3 : count > 3 ? count : 0,
    })
  }
  return days
}

export const nowPlaying: NowPlaying = {
  title: "Everything In Its Right Place",
  artists: "Radiohead",
  album: "Kid A",
  albumArt: art,
  url: "https://open.spotify.com/",
  progressMs: 151_000,
  durationMs: 251_000,
}

export const nowWatching: NowWatching = {
  title: "Severance",
  details: "S2 E3 · Who Is Alive?",
  poster: art,
  runtime: "52m",
  progress: 0.4,
  url: "https://thetvdb.com/dereferrer/series/371980",
}

export const reading: Reading = {
  title: "Killing Floor",
  author: "Lee Child",
  series: "Jack Reacher #1",
  cover: art,
  url: "https://hardcover.app/",
  page: 213,
  pages: 532,
  progress: 0.4,
  // Just now, so it's live
  readAt: new Date().toISOString(),
  finishedAt: null,
}

export const game: Game = {
  title: "Grand Theft Auto VI",
  details: "PS5 · 30h 42m played",
  cover: art,
  url: "https://store.playstation.com/",
  // Being played
  playedAt: null,
}

export const gamingStats: GamingStats = {
  hours: 4513,
  games: 89,
  trophyLevel: 276,
  trophies: { bronze: 1603, silver: 432, gold: 129, platinum: 2 },
  top: [
    ["Metal Gear Solid V: The Phantom Pain", "PS4", 1162],
    ["Horizon Forbidden West", "PS5", 281],
    ["Galak-Z", "PS4", 234],
    ["Just Cause 3", "PS4", 146],
    ["Enter the Gungeon", "PS4", 146],
  ].map(([title, console, hours], index) =>
    playedGame(title as string, console as string, hours as number, index + 10)
  ),
  recent: [
    ["Grand Theft Auto VI", "PS5", 31],
    ["Castlevania: Belmont's Curse", "PS5", 12],
    ["Galak-Z", "PS4", 234],
    ["Marvel's Wolverine", "PS5", 24],
    ["Well Dweller", "PS5", 9],
  ].map(([title, console, hours], index) =>
    playedGame(title as string, console as string, hours as number, index)
  ),
  almostDone: [
    ["Well Dweller", 98],
    ["Marvel's Spider-Man 2", 94],
    ["God of War Ragnarök", 92],
    ["Marvel's Spider-Man: Miles Morales", 91],
    ["Marvel's Spider-Man", 91],
  ].map(([title, progress]) => ({
    title: title as string,
    progress: progress as number,
  })),
}

export const psnStats: PsnStats = {
  hours: 4513,
  games: 89,
  sessions: 3130,
  since: 2015,
  trophyLevel: 276,
  levelProgress: 20,
  trophies: gamingStats.trophies,
  completion: 43,
  consoles: [
    { name: "PS4", hours: 3015, games: 49 },
    { name: "PS5", hours: 1499, games: 40 },
  ],
  genres: [
    ["Action", 5342, 79],
    ["Adventure", 1399, 39],
    ["Role playing", 489, 18],
    ["Shooter", 241, 4],
    ["Puzzle", 73, 4],
  ].map(([name, hours, games]) => ({
    name: name as string,
    hours: hours as number,
    games: games as number,
  })),
  years: [5, 21, 7, 9, 1, 4, 6, 3, 4, 11, 7, 11].map((games, index) => ({
    year: String(2015 + index),
    games,
  })),
  progress: [17, 12, 10, 12, 4, 7, 10, 9, 8, 6, 2].map((games, index) => ({
    range: index === 10 ? "100" : `${index * 10}–${index * 10 + 9}`,
    games,
  })),
  hoursAndTrophies: [
    ["Metal Gear Solid V: The Phantom Pain", 1162, 69],
    ["Horizon Forbidden West", 281, 90],
    ["Ghost of Tsushima", 123, 87],
    ["Marvel's Wolverine", 39, 100],
    ["Grand Theft Auto VI", 32, 8],
    ["Well Dweller", 14, 98],
    ["Dog Man: Mission Impawsible", 9, 26],
    ["SlashZero", 1, 5],
  ].map(([title, hours, progress]) => ({
    title: title as string,
    hours: hours as number,
    progress: progress as number,
  })),
  mostPlayed: gamingStats.top,
  mostSessions: gamingStats.top.map((played, index) => ({
    ...played,
    sessions: 280 - index * 40,
  })),
  recent: gamingStats.recent,
  almostDone: gamingStats.almostDone.map((done) => ({ ...done, icon: art })),
  platinums: [
    {
      title: "Marvel's Wolverine",
      icon: art,
      earnedAt: "2026-09-28T16:01:48Z",
    },
    { title: "Maneater", icon: art, earnedAt: "2021-11-30T10:40:32Z" },
  ],
  latestTrophies: [
    ["Sneakthief", "bronze", 7],
    ["Trust", "bronze", 58.2],
    ["Armed to the Fangs", "gold", 28.4],
    ["Shadow Work", "silver", 37.9],
  ].map(([name, type, rarity], index) => ({
    name: name as string,
    detail: "",
    game: index < 2 ? "Grand Theft Auto VI" : "Castlevania: Belmont's Curse",
    type: type as PsnStats["latestTrophies"][number]["type"],
    icon: art,
    rarity: rarity as number,
    earnedAt: new Date(Date.UTC(2026, 11, 7, 18 - index)).toISOString(),
  })),
}

/** A played game for the lists, last played a few days apart. */
function playedGame(
  title: string,
  console: string,
  hours: number,
  daysAgo: number
) {
  return {
    title,
    console,
    cover: art,
    url: `https://store.playstation.com/search/${encodeURIComponent(title)}`,
    hours,
    playedAt: new Date(Date.UTC(2026, 11, 7 - daysAgo * 3, 21)).toISOString(),
  }
}

export const gitHubStats: GitHubStats = {
  publicRepos: 74,
  followers: 112,
  stars: 389,
  forks: 61,
  commits: 4213,
  languages: [
    { name: "TypeScript", repos: 21 },
    { name: "JavaScript", repos: 18 },
    { name: "PHP", repos: 9 },
    { name: "CSS", repos: 6 },
  ],
  topRepos: [
    { name: "MMM-Mobile", stars: 120, url: "https://github.com/ryck" },
    { name: "rtk-query-devtools", stars: 84, url: "https://github.com/ryck" },
    { name: "MMM-TFL-Arrivals", stars: 41, url: "https://github.com/ryck" },
  ],
  site: { commits: 197, createdAt: "2026-11-11T03:09:43Z" },
  contributions: {
    year: 2026,
    streaks: { current: 6, longest: 23 },
    busiestDay: { date: "2026-03-12", count: 41 },
    days: sampleDays("2025-11-16", "2026-11-15"),
  },
}

export const npmStats: NpmStats = { week: 312, month: 1408, year: 15_220 }

const tracks = [
  ["Everything In Its Right Place", "Radiohead"],
  ["Teardrop", "Massive Attack"],
  ["Windowlicker", "Aphex Twin"],
  ["Roygbiv", "Boards of Canada"],
  ["Svefn-g-englar", "Sigur Rós"],
].map(([title, artists]) => ({
  title: title ?? "",
  artists: artists ?? "",
  url: "https://open.spotify.com/",
  albumArt: art,
}))

const artists = [
  "Radiohead",
  "Massive Attack",
  "Aphex Twin",
  "Boards of Canada",
  "Sigur Rós",
].map((name) => ({ name, url: "https://open.spotify.com/", image: art }))

const top = { artists, tracks }

export const spotifyStats: SpotifyStats = {
  top: { short_term: top, medium_term: top, long_term: top },
  recent: tracks.map((track, index) => ({
    ...track,
    playedAt: new Date(Date.UTC(2026, 10, 14, 18 - index)).toISOString(),
  })),
}

export const healthToday: HealthToday = {
  date: "2026-11-15",
  updatedAt: "2026-11-15T12:08:37Z",
  metrics: {
    steps: 6214,
    distanceKm: 4.6,
    activeEnergyKcal: 412,
    basalEnergyKcal: 1610,
    totalEnergyKcal: 2022,
    exerciseMinutes: 24,
    flightsClimbed: 7,
    daylightMinutes: 38,
    walkingSpeedKmh: 4.8,
    stepLengthCm: 71,
    walkingAsymmetryPercent: 0.8,
    heartRate: 74,
    restingHeartRate: 61,
    walkingHeartRate: 96,
    heartRateVariability: 43,
    bloodOxygenPercent: 97.5,
  },
  sleep: {
    start: "2026-11-14T23:12:00Z",
    end: "2026-11-15T06:58:00Z",
    minutes: 446,
    deepMinutes: 52,
    remMinutes: 98,
    coreMinutes: 296,
    awakeMinutes: 20,
    heartRate: 58,
    metrics: {
      respiratoryRate: 14.2,
      wristTemperature: 35.6,
      breathingDisturbances: 3.1,
    },
  },
}

export const flightStats: FlightStats = {
  updatedAt: "2026-11-15T12:08:37Z",
  flights: 120,
  distanceKm: 214_380,
  hours: 362,
  airports: 41,
  airlines: 22,
  countries: 19,
  domestic: 14,
  international: 106,
  longHaul: 9,
  since: 2010,
  topRoutes: [
    { route: "LHR ⇄ MAD", count: 18 },
    { route: "LGW ⇄ BCN", count: 9 },
    { route: "LHR ⇄ JFK", count: 6 },
    { route: "STN ⇄ OPO", count: 4 },
    { route: "LGW ⇄ LIS", count: 3 },
  ],
  topAirlines: [
    { name: "Iberia", count: 31 },
    { name: "British Airways", count: 24 },
    { name: "EasyJet", count: 15 },
    { name: "Ryanair", count: 11 },
    { name: "TAP Air Portugal", count: 6 },
  ],
  topAirports: [
    { iata: "LHR", city: "London", count: 52 },
    { iata: "MAD", city: "Madrid", count: 40 },
    { iata: "LGW", city: "London", count: 23 },
    { iata: "BCN", city: "Barcelona", count: 14 },
    { iata: "JFK", city: "New York", count: 12 },
  ],
  countryVisits: [
    { code: "ES", name: "Spain", count: 34 },
    { code: "GB", name: "United Kingdom", count: 30 },
    { code: "US", name: "United States", count: 8 },
    { code: "PT", name: "Portugal", count: 6 },
    { code: "FR", name: "France", count: 4 },
    { code: "IT", name: "Italy", count: 3 },
    { code: "DE", name: "Germany", count: 2 },
    { code: "JP", name: "Japan", count: 1 },
  ],
  routes: [
    { from: "LHR", to: "MAD", count: 18, type: "international" },
    { from: "BCN", to: "LGW", count: 9, type: "international" },
    { from: "JFK", to: "LHR", count: 6, type: "longHaul" },
    { from: "OPO", to: "STN", count: 4, type: "international" },
    { from: "LGW", to: "LIS", count: 3, type: "international" },
  ],
  airportLocations: [
    {
      iata: "BCN",
      city: "Barcelona",
      code: "ES",
      longitude: 2.08,
      latitude: 41.3,
    },
    {
      iata: "JFK",
      city: "New York",
      code: "US",
      longitude: -73.78,
      latitude: 40.64,
    },
    {
      iata: "LGW",
      city: "London",
      code: "GB",
      longitude: -0.19,
      latitude: 51.15,
    },
    {
      iata: "LHR",
      city: "London",
      code: "GB",
      longitude: -0.45,
      latitude: 51.47,
    },
    {
      iata: "LIS",
      city: "Lisbon",
      code: "PT",
      longitude: -9.14,
      latitude: 38.77,
    },
    {
      iata: "MAD",
      city: "Madrid",
      code: "ES",
      longitude: -3.57,
      latitude: 40.47,
    },
    {
      iata: "OPO",
      city: "Porto",
      code: "PT",
      longitude: -8.68,
      latitude: 41.24,
    },
    {
      iata: "STN",
      city: "London",
      code: "GB",
      longitude: 0.24,
      latitude: 51.89,
    },
  ],
}

export const spotifyWrapped: SpotifyWrapped = {
  songs: 2796,
  artists: 266,
  albums: 2130,
  hours: 158,
  explicit: 5,
  averageLength: 203,
  oldest: { ...tracks[0]!, year: 1950 },
  periods: [
    { name: "4 weeks", songs: 341, artists: 20 },
    { name: "6 months", songs: 1363, artists: 130 },
    { name: "12 months", songs: 2796, artists: 266 },
  ],
  decades: [3, 5, 22, 70, 240, 520, 760, 1176].map((songs, index) => ({
    decade: `${1950 + index * 10}s`,
    songs,
  })),
  lengths: [40, 230, 700, 1110, 560, 90, 66].map((songs, minute) => ({
    minutes: minute === 6 ? "6+" : String(minute),
    songs,
  })),
  artistSongs: artists.map(({ name }, index) => ({
    name,
    songs: 70 - index * 9,
  })),
  hoursOfDay: Array.from({ length: 24 }, (_, hour) => ({
    hour: String(hour).padStart(2, "0"),
    plays: [8, 9, 12, 13, 17, 18, 20].includes(hour) ? (hour % 7) + 3 : 0,
  })),
  topSongs: tracks,
  topArtists: artists,
  topAlbums: tracks.map(({ title, artists: by, url, albumArt }, index) => ({
    name: title,
    artists: by,
    url,
    image: albumArt,
    songs: 25 - index * 3,
  })),
  onRepeat: tracks.toReversed(),
  rising: tracks.slice(2),
  recent: spotifyStats.recent ?? [],
}
