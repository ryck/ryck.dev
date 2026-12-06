import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
  exchangeRefreshTokenForAuthTokens,
  getBasicPresence,
  getUserPlayedGames,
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
  async (): Promise<Game | null> => {
    // Sessions last hours; a minute's caching keeps Sony from noticing
    setResponseHeader(
      "Cache-Control",
      "public, s-maxage=60, stale-while-revalidate=60"
    )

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
