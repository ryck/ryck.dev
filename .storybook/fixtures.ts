import type { CarStats } from "../src/lib/car"
import type { FlightStats } from "../src/lib/flights"
import type { BookStats, Reading, ShelfBook } from "../src/lib/hardcover"
import type { HealthDay, LatestHealth } from "../src/lib/health"
import type { NowWatching, PlexStats } from "../src/lib/plex"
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

// A month of finished days before healthToday, with made-up numbers
export const healthHistory: Array<HealthDay> = Array.from(
  { length: 30 },
  (_, index) => {
    const date = new Date(Date.UTC(2026, 9, 16 + index))
      .toISOString()
      .slice(0, 10)
    const weekend = [0, 6].includes(new Date(date).getUTCDay())
    return {
      date,
      steps: weekend ? 11_200 + index * 40 : 6400 + (index % 5) * 900,
      exerciseMinutes: weekend ? 48 : 12 + (index % 4) * 6,
      activeEnergyKcal: weekend ? 640 : 380 + (index % 5) * 30,
      restingHeartRate: 58 + (index % 4),
      heartRateVariability: 38 + (index % 6) * 2,
      sleepMinutes: 400 + (index % 7) * 12,
    }
  }
)

/** The history with nothing kept for these days, as the server returns them. */
export const healthHistoryWithout = (dates: Array<string>) =>
  healthHistory.map((day) =>
    dates.includes(day.date) ? { date: day.date } : day
  )

export const healthToday: LatestHealth = {
  date: "2026-11-15",
  daysAgo: 0,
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

// A year of made-up driving
const carMonths = [180, 210, 160, 240, 310, 280, 420, 390, 220, 250, 190, 230]
export const carStats: CarStats = {
  vehicle: "Volkswagen",
  since: "Jan 2026",
  trips: 214,
  distanceKm: 3080,
  drivingHours: 96.4,
  avgTripKm: 14.4,
  avgTripMinutes: 27,
  avgSpeedKmh: 32,
  topSpeedKmh: 128,
  maxRpm: 4210,
  maxCoolantC: 96,
  months: carMonths.map((value, i) => ({
    label: new Date(Date.UTC(2026, 1 + i, 15)).toLocaleString("en-GB", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    }),
    value,
  })),
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
    (label, i) => ({ label, value: [28, 31, 26, 30, 35, 38, 26][i] })
  ),
  hours: Array.from({ length: 24 }, (_, hour) => ({
    label: String(hour).padStart(2, "0"),
    value: [
      0, 0, 0, 0, 0, 0, 2, 9, 24, 14, 10, 12, 15, 11, 12, 16, 22, 28, 18, 9, 6,
      4, 1, 1,
    ][hour],
  })),
  speedBands: [
    { label: "Stopped", value: 1120 },
    { label: "1–30", value: 1890 },
    { label: "30–50", value: 1610 },
    { label: "50–80", value: 740 },
    { label: "80–110", value: 310 },
    { label: "110+", value: 110 },
  ],
  rpmBands: [
    { label: "Under 1,000", value: 1810 },
    { label: "1,000–2,000", value: 2960 },
    { label: "2,000–3,000", value: 870 },
    { label: "3,000+", value: 140 },
  ],
  warmUpMinutes: 7.5,
  coldStarts: 96,
  batteryMinV: 11.6,
  batteryMaxV: 14.6,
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
  details: {
    passport: [
      {
        year: "2024",
        flights: 42,
        distanceKm: 70_480,
        minutes: 6120,
        airports: [
          { iata: "LHR", code: "GB", count: 30 },
          { iata: "MAD", code: "ES", count: 24 },
          { iata: "JFK", code: "US", count: 6 },
          { iata: "LGW", code: "GB", count: 12 },
          { iata: "BCN", code: "ES", count: 12 },
        ],
        airlines: [
          { label: "Iberia", count: 22 },
          { label: "British Airways", count: 14 },
          { label: "EasyJet", count: 6 },
        ],
        countries: ["GB", "ES", "US"],
        mainAirport: {
          iata: "LHR",
          code: "GB",
          count: 30,
          destinations: [
            { iata: "MAD", code: "ES", count: 24 },
            { iata: "JFK", code: "US", count: 6 },
          ],
        },
        routes: [
          { from: "LHR", to: "MAD", count: 24, type: "international" },
          { from: "BCN", to: "LGW", count: 12, type: "international" },
          { from: "JFK", to: "LHR", count: 6, type: "longHaul" },
        ],
      },
      {
        year: "2025",
        flights: 48,
        distanceKm: 92_700,
        minutes: 7980,
        airports: [
          { iata: "LHR", code: "GB", count: 40 },
          { iata: "MAD", code: "ES", count: 34 },
          { iata: "OPO", code: "PT", count: 8 },
          { iata: "STN", code: "GB", count: 8 },
          { iata: "JFK", code: "US", count: 6 },
        ],
        airlines: [
          { label: "Iberia", count: 28 },
          { label: "British Airways", count: 10 },
          { label: "Ryanair", count: 8 },
          { label: "TAP Air Portugal", count: 2 },
        ],
        countries: ["GB", "ES", "PT", "US"],
        mainAirport: {
          iata: "LHR",
          code: "GB",
          count: 40,
          destinations: [
            { iata: "MAD", code: "ES", count: 34 },
            { iata: "JFK", code: "US", count: 6 },
          ],
        },
        routes: [
          { from: "LHR", to: "MAD", count: 34, type: "international" },
          { from: "OPO", to: "STN", count: 8, type: "international" },
          { from: "JFK", to: "LHR", count: 6, type: "longHaul" },
        ],
      },
    ],
    years: [
      { label: "2022", count: 30 },
      { label: "2023", count: 0 },
      { label: "2024", count: 42 },
      { label: "2025", count: 48 },
    ],
    distanceByYear: [
      { label: "2022", count: 51_200 },
      { label: "2023", count: 0 },
      { label: "2024", count: 70_480 },
      { label: "2025", count: 92_700 },
    ],
    months: [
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
    ].map((label, index) => ({
      label,
      count: [6, 5, 8, 9, 11, 14, 16, 15, 12, 9, 7, 8][index],
    })),
    weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
      (label, index) => ({ label, count: [19, 12, 14, 10, 24, 18, 23][index] })
    ),
    hours: Array.from({ length: 24 }, (_, hour) => ({
      label: String(hour).padStart(2, "0"),
      count: hour < 6 ? 0 : Math.round(8 - Math.abs(hour - 14) / 2),
    })),
    distances: [
      { label: "0–500", count: 8 },
      { label: "500–1,000", count: 22 },
      { label: "1,000–2,000", count: 71 },
      { label: "2,000–4,000", count: 10 },
      { label: "4,000–8,000", count: 6 },
      { label: "8,000+", count: 3 },
    ],
    delays: [
      { label: "Early", count: 31 },
      { label: "On time", count: 52 },
      { label: "15–30m", count: 14 },
      { label: "30–60m", count: 9 },
      { label: "1h+", count: 6 },
    ],
    averageDelay: 9,
    aircraft: [
      { label: "Airbus A320", count: 48 },
      { label: "Airbus A321neo", count: 21 },
      { label: "Boeing 737-800", count: 18 },
      { label: "Boeing 777-300ER", count: 6 },
      { label: "Airbus A350-1000", count: 3 },
    ],
    manufacturers: [
      { label: "Airbus", count: 84 },
      { label: "Boeing", count: 30 },
      { label: "Embraer", count: 6 },
    ],
    alliances: [
      { label: "Oneworld", count: 61 },
      { label: "None", count: 45 },
      { label: "SkyTeam", count: 9 },
      { label: "Star Alliance", count: 5 },
    ],
    airlines: [
      { label: "Iberia", count: 31 },
      { label: "British Airways", count: 24 },
      { label: "EasyJet", count: 15 },
      { label: "Ryanair", count: 11 },
      { label: "TAP Air Portugal", count: 6 },
    ],
    airports: [
      { label: "LHR · London", count: 52 },
      { label: "MAD · Madrid", count: 40 },
      { label: "LGW · London", count: 23 },
      { label: "BCN · Barcelona", count: 14 },
      { label: "JFK · New York", count: 12 },
    ],
    longest: { route: "New York → London", distanceKm: 5540, minutes: 410 },
    shortest: { route: "Madrid → Barcelona", distanceKm: 483, minutes: 75 },
  },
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

const film = (
  key: string,
  title: string,
  details: string,
  watchedAt?: string
) => ({
  key,
  title,
  details,
  poster: null,
  url: `https://www.imdb.com/find/?q=${encodeURIComponent(title)}`,
  watchedAt,
})

export const plexStats: PlexStats = {
  since: "2026-03-31T18:09:44Z",
  films: 161,
  filmPlays: 167,
  filmHours: 301,
  filmsInLibrary: 1026,
  averageFilm: 108,
  episodes: 2317,
  shows: 72,
  showsFinished: 25,
  showHours: 1378,
  filmDecades: [
    { label: "1990s", count: 4 },
    { label: "2000s", count: 14 },
    { label: "2010s", count: 38 },
    { label: "2020s", count: 105 },
  ],
  filmLengths: [
    { label: "0–90", count: 29 },
    { label: "90–120", count: 88 },
    { label: "120–150", count: 37 },
    { label: "150+", count: 7 },
  ],
  filmGenres: [
    { label: "Action", count: 82 },
    { label: "Animation", count: 43 },
    { label: "Adventure", count: 35 },
    { label: "Comedy", count: 33 },
    { label: "Science Fiction", count: 27 },
  ],
  filmCountries: [
    { label: "United States of America", count: 140 },
    { label: "United Kingdom", count: 9 },
    { label: "Japan", count: 6 },
    { label: "Spain", count: 4 },
  ],
  directors: [
    { label: "Jeff Wamester", count: 7 },
    { label: "Santiago Segura", count: 5 },
    { label: "Justin Lin", count: 4 },
    { label: "Antoine Fuqua", count: 3 },
  ],
  showGenres: [
    { label: "Drama", count: 980 },
    { label: "Animation", count: 690 },
    { label: "Action", count: 610 },
    { label: "Comedy", count: 590 },
    { label: "Crime", count: 530 },
  ],
  recentFilms: [
    film(
      "1",
      "Paddington in Peru",
      "2024 · Dougal Wilson",
      "2026-12-07T19:30:00Z"
    ),
    film(
      "2",
      "Wallace & Gromit: Vengeance Most Fowl",
      "2024 · Nick Park",
      "2026-12-01T20:10:00Z"
    ),
    film("3", "Robot Dreams", "2023 · Pablo Berger", "2026-11-22T18:45:00Z"),
  ],
  topFilms: [
    film("30", "Paddington in Peru", "3 times"),
    film("31", "Robot Dreams", "2 times"),
    film("32", "Wallace & Gromit: Vengeance Most Fowl", "2024"),
  ],
  topShows: [
    film("10", "Modern Family", "250 episodes"),
    film("11", "Bluey", "153 episodes"),
    film("12", "The Rookie", "144 episodes"),
  ],
  almostFinished: [
    { title: "Bluey", progress: 99 },
    { title: "Third Watch", progress: 99 },
    { title: "X-Men '97", progress: 89 },
  ],
  months: [
    "Mar ’26",
    "Apr ’26",
    "May ’26",
    "Jun ’26",
    "Jul ’26",
    "Aug ’26",
    "Sep ’26",
    "Oct ’26",
    "Nov ’26",
    "Dec ’26",
  ].map((label, index) => ({
    label,
    count: [1, 34, 10, 16, 26, 18, 19, 30, 16, 4][index],
  })),
  weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
    (label, index) => ({ label, count: [13, 23, 40, 13, 34, 36, 15][index] })
  ),
  hours: Array.from({ length: 24 }, (_, hour) => ({
    label: String(hour).padStart(2, "0"),
    count: hour < 7 ? 1 : Math.round(9 - Math.abs(hour - 15)),
  })),
  recent: [
    film("20", "Bluey", "S3 E12 · Bike", "2026-12-08T17:30:00Z"),
    film("21", "Paddington in Peru", "2024", "2026-12-07T19:30:00Z"),
  ],
}

const shelfBook = (
  key: string,
  title: string,
  author: string,
  pages: number,
  year: number,
  finishedAt: string | null
): ShelfBook => ({
  key,
  title,
  author,
  cover: null,
  url: `https://hardcover.app/books/${key}`,
  pages,
  year,
  finishedAt,
})

export const bookStats: BookStats = {
  read: 48,
  reads: 50,
  rereads: 2,
  pages: 24_310,
  authors: 31,
  series: 9,
  wantToRead: 6,
  since: 2010,
  averagePages: 498,
  longest: shelfBook(
    "monte-cristo",
    "The Count of Monte Cristo",
    "Alexandre Dumas",
    1276,
    1846,
    "2018-03-31"
  ),
  oldest: shelfBook(
    "monte-cristo",
    "The Count of Monte Cristo",
    "Alexandre Dumas",
    1276,
    1846,
    "2018-03-31"
  ),
  goal: { year: 2026, target: 12, done: 5 },
  years: Array.from({ length: 17 }, (_, index) => ({
    label: String(2010 + index),
    count: [4, 6, 2, 0, 3, 5, 1, 2, 8, 3, 0, 1, 2, 4, 2, 2, 5][index],
  })),
  decades: [
    { label: "1840s", count: 1 },
    { label: "1950s", count: 1 },
    { label: "1990s", count: 12 },
    { label: "2000s", count: 21 },
    { label: "2010s", count: 9 },
    { label: "2020s", count: 4 },
  ],
  lengths: [
    { label: "0–200", count: 2 },
    { label: "200–400", count: 14 },
    { label: "400–600", count: 18 },
    { label: "600–800", count: 9 },
    { label: "800+", count: 5 },
  ],
  genres: [
    { label: "Fantasy", count: 22 },
    { label: "Adventure", count: 15 },
    { label: "Thriller", count: 11 },
    { label: "Science Fiction", count: 9 },
    { label: "Classics", count: 7 },
  ],
  moods: [
    { label: "Adventurous", count: 30 },
    { label: "Dark", count: 18 },
    { label: "Tense", count: 15 },
    { label: "Funny", count: 8 },
  ],
  topAuthors: [
    { label: "Terry Pratchett", count: 6 },
    { label: "Ursula K. Le Guin", count: 4 },
    { label: "Lee Child", count: 3 },
  ],
  topSeries: [
    { label: "Discworld", count: 6 },
    { label: "Earthsea", count: 4 },
  ],
  ratings: [
    { label: "1★", count: 0 },
    { label: "2★", count: 2 },
    { label: "3★", count: 9 },
    { label: "4★", count: 14 },
    { label: "5★", count: 6 },
  ],
  recent: [
    shelfBook(
      "killing-floor",
      "Killing Floor",
      "Lee Child",
      524,
      1997,
      "2026-11-30"
    ),
    shelfBook("mort", "Mort", "Terry Pratchett", 315, 1987, "2026-10-12"),
    shelfBook(
      "a-wizard-of-earthsea",
      "A Wizard of Earthsea",
      "Ursula K. Le Guin",
      183,
      1968,
      "2026-08-02"
    ),
  ],
  longestBooks: [
    shelfBook(
      "monte-cristo",
      "The Count of Monte Cristo",
      "Alexandre Dumas",
      1276,
      1846,
      "2018-03-31"
    ),
    shelfBook(
      "cryptonomicon",
      "Cryptonomicon",
      "Neal Stephenson",
      1168,
      1999,
      null
    ),
  ],
}
