import { createServerFn } from "@tanstack/react-start"
import { shareFor } from "@/lib/cache"
import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
  exchangeRefreshTokenForAuthTokens,
  getBasicPresence,
  getUserPlayedGames,
  getUserTitles,
  getUserTrophyProfileSummary,
} from "psn-api"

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
export const getGaming = createServerFn({ method: "GET" }).handler(
  // Sessions last hours; a minute's caching keeps Sony from noticing
  shareFor(60, async (): Promise<Game | null> => {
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
  })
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

type PlayedGame = {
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

/**
 * Totals across every game played on PlayStation, with trophies, or null when
 * PSN can't be reached.
 */
export const getGamingStats = createServerFn({ method: "GET" }).handler(
  // Totals move by hours a day at most
  shareFor(3600, async (): Promise<GamingStats | null> => {
    try {
      const auth = await authorize()
      if (!auth) return null
      const [summary, trophyTitles, titles] = await Promise.all([
        getUserTrophyProfileSummary(auth, "me"),
        getUserTitles(auth, "me", { limit: PAGE_SIZE }),
        (async () => {
          const all = []
          for (let offset = 0; ; offset += PAGE_SIZE) {
            const page = await getUserPlayedGames(auth, "me", {
              limit: PAGE_SIZE,
              offset,
            })
            all.push(...page.titles)
            if (all.length >= page.totalItemCount || !page.titles.length) {
              return all
            }
          }
        })(),
      ])
      // Games only, not the apps PSN counts too, like Netflix
      const games = titles
        .filter(({ category }) => category in consoles)
        .map((title) => ({
          title: title.name,
          console: consoles[title.category],
          cover: title.imageUrl ? `${title.imageUrl}?w=${COVER_WIDTH}` : null,
          url: `https://store.playstation.com/concept/${title.concept.id}`,
          hours: Math.round(hoursOf(title.playDuration)),
          playedAt: title.lastPlayedDateTime,
        }))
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
  })
)
