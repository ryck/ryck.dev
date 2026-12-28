import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { shareFor } from "@/lib/cache"
import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
  exchangeRefreshTokenForAuthTokens,
  getBasicPresence,
  getTitleTrophies,
  getUserPlayedGames,
  getUserTitles,
  getUserTrophiesEarnedForTitle,
  getUserTrophyProfileSummary,
} from "psn-api"
import type { AuthorizationPayload } from "psn-api"

export type Game = {
  title: string
  /** The console and time played, like "PS5 · 30h 42m played". */
  details: string
  cover: string | null
  url: string
  /** When it was last played; null while it's being played. */
  playedAt: string | null
}

// The icon shows at 64px; twice that stays sharp on retina screens
const COVER_WIDTH = 128

// Sony's tokens last an hour, with a refresh token good for days, so they're
// kept between requests rather than signing in with the NPSSO every time
let tokens: { access: string; refresh: string; expiresAt: number } | null = null

async function authorize() {
  if (tokens && Date.now() < tokens.expiresAt) {
    return { accessToken: tokens.access }
  }
  const npsso = process.env.PSN_NPSSO
  if (!npsso) {
    console.warn("PSN: missing PSN_NPSSO")
    return null
  }
  const signIn = async () =>
    exchangeAccessCodeForAuthTokens(await exchangeNpssoForAccessCode(npsso))
  const auth = tokens
    ? await exchangeRefreshTokenForAuthTokens(tokens.refresh).catch(signIn)
    : await signIn()
  tokens = {
    access: auth.accessToken,
    refresh: auth.refreshToken,
    // A minute early, so a token never runs out mid-request
    expiresAt: Date.now() + (auth.expiresIn - 60) * 1000,
  }
  return { accessToken: tokens.access }
}

/** "PT30H42M35S" as 30.7. */
function hoursOf(duration: string) {
  const [, h = "0", m = "0"] = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(duration) ?? []
  return Number(h) + Number(m) / 60
}

/** "PT30H42M35S" as "30h 42m played". */
function playtime(duration: string) {
  const [, hours = "0", minutes = "0"] =
    /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(duration) ?? []
  return Number(hours) ? `${hours}h ${minutes}m played` : `${minutes}m played`
}

const consoles: Record<string, string> = {
  ps5_native_game: "PS5",
  ps4_game: "PS4",
}

/**
 * The game being played on the PlayStation, or else the last one played, or
 * null when PSN can't be reached.
 */
export const fetchGaming = createServerOnlyFn(
  async (): Promise<Game | null> => {
    try {
      const auth = await authorize()
      if (!auth) return null
      const [presence, played] = await Promise.all([
        getBasicPresence(auth, "me"),
        getUserPlayedGames(auth, "me", { limit: 10, offset: 0 }),
      ])
      const live = presence.basicPresence.gameTitleInfoList?.[0]
      // The game being played, or the last one, with its play time
      const title = live
        ? played.titles.find(
            ({ titleId, concept }) =>
              titleId === live.npTitleId ||
              concept.titleIds.includes(live.npTitleId)
          )
        : played.titles[0]
      if (!live && !title) return null

      const cover = title?.imageUrl ?? live?.conceptIconUrl ?? null
      const name = title?.name ?? live?.titleName ?? ""
      return {
        title: name,
        details: [
          (title && consoles[title.category]) ?? live?.format,
          title && playtime(title.playDuration),
        ]
          .filter(Boolean)
          .join(" · "),
        cover: cover && `${cover}?w=${COVER_WIDTH}`,
        // A game only just started may not be in the list yet
        url: title
          ? `https://store.playstation.com/concept/${title.concept.id}`
          : `https://store.playstation.com/search/${encodeURIComponent(name)}`,
        playedAt: live ? null : (title?.lastPlayedDateTime ?? null),
      }
    } catch (error) {
      console.warn("PSN:", error instanceof Error ? error.message : error)
      // A refused token may have expired; sign in again next time
      tokens = null
      return null
    }
  }
)

/** fetchGaming, for the page; /api/me calls it directly. */
export const getGaming = createServerFn({ method: "GET" }).handler(
  // Sessions last hours; a minute's caching keeps Sony from noticing
  shareFor(60, () => fetchGaming())
)

export type GamingStats = {
  /** Hours played across every game */
  hours: number
  games: number
  trophyLevel: number
  trophies: { bronze: number; silver: number; gold: number; platinum: number }
  /** The most played games, most hours first */
  top: Array<PlayedGame>
  /** The last games played, latest first */
  recent: Array<PlayedGame>
  /** The unfinished games with the most trophies earned, as a percentage */
  almostDone: Array<{ title: string; progress: number }>
}

export type PlayedGame = {
  title: string
  console: string
  cover: string | null
  url: string
  hours: number
  playedAt: string
}

// How many games each list shows
const LIST_SIZE = 5

// Enough for every game in one or two pages
const PAGE_SIZE = 200

type PlayedTitle = Awaited<
  ReturnType<typeof getUserPlayedGames>
>["titles"][number]

/** Every game played, a page at a time, leaving out apps like Netflix. */
async function playedGames(auth: AuthorizationPayload) {
  const all: Array<PlayedTitle> = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await getUserPlayedGames(auth, "me", {
      limit: PAGE_SIZE,
      offset,
    })
    all.push(...page.titles)
    if (all.length >= page.totalItemCount || !page.titles.length) {
      return all.filter(({ category }) => category in consoles)
    }
  }
}

function playedGame(title: PlayedTitle): PlayedGame {
  return {
    title: title.name,
    console: consoles[title.category],
    cover: title.imageUrl ? `${title.imageUrl}?w=${COVER_WIDTH}` : null,
    url: `https://store.playstation.com/concept/${title.concept.id}`,
    hours: Math.round(hoursOf(title.playDuration)),
    playedAt: title.lastPlayedDateTime,
  }
}

/**
 * Totals across every game played on PlayStation, with trophies, or null when
 * PSN can't be reached.
 */
export const fetchGamingStats = createServerOnlyFn(
  async (): Promise<GamingStats | null> => {
    try {
      const auth = await authorize()
      if (!auth) return null
      const [summary, trophyTitles, titles] = await Promise.all([
        getUserTrophyProfileSummary(auth, "me"),
        getUserTitles(auth, "me", { limit: PAGE_SIZE }),
        playedGames(auth),
      ])
      const games = titles.map(playedGame)
      return {
        hours: games.reduce((total, game) => total + game.hours, 0),
        games: games.length,
        trophyLevel: Number(summary.trophyLevel),
        trophies: summary.earnedTrophies,
        top: games.toSorted((a, b) => b.hours - a.hours).slice(0, LIST_SIZE),
        recent: games
          .toSorted((a, b) => b.playedAt.localeCompare(a.playedAt))
          .slice(0, LIST_SIZE),
        almostDone: trophyTitles.trophyTitles
          .filter(({ progress }) => progress < 100)
          .toSorted((a, b) => b.progress - a.progress)
          .slice(0, LIST_SIZE)
          .map(({ trophyTitleName, progress }) => ({
            // Some lists are named like "Well Dweller Trophies"
            title: trophyTitleName.replace(/ Trophies$/, ""),
            progress,
          })),
      }
    } catch (error) {
      console.warn("PSN stats:", error instanceof Error ? error.message : error)
      tokens = null
      return null
    }
  }
)

/** fetchGamingStats, for the page; /api/me calls it directly. */
export const getGamingStats = createServerFn({ method: "GET" }).handler(
  // Totals move by hours a day at most
  shareFor(3600, () => fetchGamingStats())
)

type TrophyType = "bronze" | "silver" | "gold" | "platinum"

export type PsnStats = {
  /** Hours played across every game */
  hours: number
  games: number
  /** How many times games were started */
  sessions: number
  /** The year of the first game played */
  since: number
  trophyLevel: number
  /** How far to the next level, as a percentage */
  levelProgress: number
  trophies: Record<TrophyType, number>
  /** The average share of each game's trophies earned, as a percentage */
  completion: number
  consoles: Array<{ name: string; hours: number; games: number }>
  /** Games count in every genre they're in */
  genres: Array<{ name: string; hours: number; games: number }>
  /** Games by the year they were first played */
  years: Array<{ year: string; games: number }>
  /** Games by the share of their trophies earned, in tens */
  progress: Array<{ range: string; games: number }>
  /** Each game with both play time and trophies */
  hoursAndTrophies: Array<{ title: string; hours: number; progress: number }>
  mostPlayed: Array<PlayedGame>
  mostSessions: Array<PlayedGame & { sessions: number }>
  recent: Array<PlayedGame>
  almostDone: Array<{ title: string; progress: number; icon: string }>
  /** Games with every trophy, or the platinum, latest first */
  platinums: Array<{ title: string; icon: string; earnedAt: string }>
  latestTrophies: Array<{
    name: string
    detail: string
    game: string
    type: TrophyType
    icon: string
    /** The share of players who have it, as a percentage */
    rarity: number
    earnedAt: string
  }>
}

// How many games each of the page's lists shows
const TOP_SIZE = 10

// How many recently played games' trophies to look through for the latest
const TROPHY_GAMES = 3

/** "ROLE_PLAYING_GAMES" as "Role playing". */
function genreName(genre: string) {
  const name = genre
    .replace(/_GAMES$/, "")
    .replaceAll("_", " ")
    .toLowerCase()
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** A name to match a game's trophy list to its play time by. */
function matchName(title: string) {
  return title
    .toLowerCase()
    .replace(/ trophies$/, "")
    .replace(/[^\p{L}\p{N}]/gu, "")
}

/** Adds each value to its key's total. */
function tally<T>(
  items: Array<T>,
  keys: (item: T) => Array<string>,
  values: (item: T) => Record<string, number>
) {
  const totals = new Map<string, Record<string, number>>()
  for (const item of items) {
    for (const key of keys(item)) {
      const total = totals.get(key) ?? {}
      for (const [name, value] of Object.entries(values(item))) {
        total[name] = (total[name] ?? 0) + value
      }
      totals.set(key, total)
    }
  }
  return totals
}

/**
 * Everything PSN knows about my games and trophies, for the PlayStation page,
 * or null when PSN can't be reached.
 */
export const getPsnStats = createServerFn({ method: "GET" }).handler(
  shareFor(3600, async (): Promise<PsnStats | null> => {
    try {
      const auth = await authorize()
      if (!auth) return null
      const [summary, { trophyTitles }, titles] = await Promise.all([
        getUserTrophyProfileSummary(auth, "me"),
        getUserTitles(auth, "me", { limit: PAGE_SIZE }),
        playedGames(auth),
      ])
      const games = titles.map((title) => ({
        ...playedGame(title),
        sessions: title.playCount,
        firstPlayedAt: title.firstPlayedDateTime,
        // PSN sends genres, though psn-api's types leave them out
        genres: (title.concept as { genres?: Array<string> }).genres ?? [],
      }))
      const byHours = games.toSorted((a, b) => b.hours - a.hours)

      // The latest trophies, from the games most recently earned in
      const latest = await Promise.all(
        trophyTitles
          .slice(0, TROPHY_GAMES)
          .map(
            async ({ npCommunicationId, npServiceName, trophyTitleName }) => {
              const options = { npServiceName }
              const [earned, defined] = await Promise.all([
                getUserTrophiesEarnedForTitle(
                  auth,
                  "me",
                  npCommunicationId,
                  "all",
                  options
                ),
                getTitleTrophies(auth, npCommunicationId, "all", options),
              ])
              return earned.trophies
                .filter((trophy) => trophy.earned && trophy.earnedDateTime)
                .map((trophy) => {
                  const about = defined.trophies.find(
                    ({ trophyId }) => trophyId === trophy.trophyId
                  )
                  return {
                    name: about?.trophyName ?? "",
                    detail: about?.trophyDetail ?? "",
                    game: trophyTitleName.replace(/ Trophies$/, ""),
                    type: trophy.trophyType,
                    icon: about?.trophyIconUrl ?? "",
                    rarity: Number(trophy.trophyEarnedRate ?? 0),
                    earnedAt: trophy.earnedDateTime ?? "",
                  }
                })
            }
          )
      )

      const hoursByName = new Map(
        games.map(({ title, hours }) => [matchName(title), hours])
      )
      const ranges = Array.from({ length: 11 }, (_, index) =>
        index === 10 ? "100" : `${index * 10}–${index * 10 + 9}`
      )
      const years = tally(
        games,
        (game) => [game.firstPlayedAt.slice(0, 4)],
        () => ({ games: 1 })
      )
      const since = Number(
        games
          .map((game) => game.firstPlayedAt)
          .toSorted()[0]
          ?.slice(0, 4)
      )

      return {
        hours: games.reduce((total, game) => total + game.hours, 0),
        games: games.length,
        sessions: games.reduce((total, game) => total + game.sessions, 0),
        since,
        trophyLevel: Number(summary.trophyLevel),
        levelProgress: summary.progress,
        trophies: summary.earnedTrophies,
        completion: Math.round(
          trophyTitles.reduce((total, { progress }) => total + progress, 0) /
            (trophyTitles.length || 1)
        ),
        consoles: [
          ...tally(
            games,
            (game) => [game.console],
            (game) => ({ hours: game.hours, games: 1 })
          ),
        ]
          .map(([name, total]) => ({
            name,
            hours: total.hours ?? 0,
            games: total.games ?? 0,
          }))
          .toSorted((a, b) => b.hours - a.hours),
        genres: [
          ...tally(
            games,
            (game) => game.genres,
            (game) => ({ hours: game.hours, games: 1 })
          ),
        ]
          .map(([genre, total]) => ({
            name: genreName(genre),
            hours: total.hours ?? 0,
            games: total.games ?? 0,
          }))
          .toSorted((a, b) => b.hours - a.hours),
        // Every year from the first, so a year without a new game shows as one
        years: Array.from(
          { length: new Date().getUTCFullYear() - since + 1 },
          (_, index) => {
            const year = String(since + index)
            return { year, games: years.get(year)?.games ?? 0 }
          }
        ),
        progress: ranges.map((range, index) => ({
          range,
          games: trophyTitles.filter(({ progress }) =>
            index === 10
              ? progress === 100
              : Math.floor(progress / 10) === index && progress < 100
          ).length,
        })),
        hoursAndTrophies: trophyTitles.flatMap(
          ({ trophyTitleName, progress }) => {
            const hours = hoursByName.get(matchName(trophyTitleName))
            // Under an hour won't sit on a log scale
            return hours
              ? [
                  {
                    title: trophyTitleName.replace(/ Trophies$/, ""),
                    hours,
                    progress,
                  },
                ]
              : []
          }
        ),
        mostPlayed: byHours.slice(0, TOP_SIZE).map(playedOnly),
        mostSessions: games
          .toSorted((a, b) => b.sessions - a.sessions)
          .slice(0, TOP_SIZE)
          .map((game) => ({ ...playedOnly(game), sessions: game.sessions })),
        recent: games
          .toSorted((a, b) => b.playedAt.localeCompare(a.playedAt))
          .slice(0, TOP_SIZE)
          .map(playedOnly),
        almostDone: trophyTitles
          .filter(({ progress }) => progress < 100)
          .toSorted((a, b) => b.progress - a.progress)
          .slice(0, TOP_SIZE)
          .map(({ trophyTitleName, progress, trophyTitleIconUrl }) => ({
            title: trophyTitleName.replace(/ Trophies$/, ""),
            progress,
            icon: trophyTitleIconUrl,
          })),
        platinums: trophyTitles
          .filter(
            ({ earnedTrophies, progress }) =>
              earnedTrophies.platinum || progress === 100
          )
          .map(
            ({ trophyTitleName, trophyTitleIconUrl, lastUpdatedDateTime }) => ({
              title: trophyTitleName.replace(/ Trophies$/, ""),
              icon: trophyTitleIconUrl,
              earnedAt: lastUpdatedDateTime,
            })
          ),
        latestTrophies: latest
          .flat()
          .toSorted((a, b) => b.earnedAt.localeCompare(a.earnedAt))
          .slice(0, TOP_SIZE),
      }
    } catch (error) {
      console.warn("PSN page:", error instanceof Error ? error.message : error)
      tokens = null
      return null
    }
  })
)

/** A game as the lists show it, without what only the charts need. */
function playedOnly({
  title,
  console,
  cover,
  url,
  hours,
  playedAt,
}: PlayedGame): PlayedGame {
  return { title, console, cover, url, hours, playedAt }
}
