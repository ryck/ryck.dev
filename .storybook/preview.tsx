import type { Decorator, Preview } from "@storybook/tanstack-react"
import { mswLoader } from "msw-storybook-addon/csf3"
import { mocked } from "storybook/test"
import {
  bookStats,
  carStats,
  flightStats,
  game,
  gamingStats,
  psnStats,
  gitHubStats,
  healthHistory,
  healthToday,
  nowPlaying,
  nowWatching,
  plexStats,
  reading,
  npmStats,
  spotifyStats,
  spotifyWrapped,
} from "./fixtures"
import { pageError, storyRouter } from "./router"
// oxlint-disable-next-line import/no-unassigned-import -- the site's styles
import "../src/styles.css"
import { getCarStats } from "../src/lib/car"
import { getFlightStats } from "../src/lib/flights"
import { getBookStats, getReading } from "../src/lib/hardcover"
import { getHealthHistory, getHealthStats } from "../src/lib/health"
import { setReducedMotion } from "../src/lib/motion"
import { getPlexStats, getWatching } from "../src/lib/plex"
import { getGaming, getGamingStats, getPsnStats } from "../src/lib/psn"
import {
  getListening,
  getSpotifyStats,
  getSpotifyWrapped,
} from "../src/lib/spotify"
import { getGitHubStats, getNpmStats } from "../src/lib/stats"

/**
 * Applies the toolbar's theme the way the site's theme script does (see
 * src/lib/theme.ts), so the theme button shows it too. It runs before the
 * story renders, rather than in an effect, which stories that wait for data
 * (pages, Bluesky replies) would hold up.
 */
const withTheme: Decorator = (Story, { globals }) => {
  const theme = globals.theme === "light" ? "light" : "dark"
  document.documentElement.classList.toggle("dark", theme === "dark")
  document.documentElement.dataset.themeChoice = theme
  try {
    sessionStorage.setItem("theme", theme)
  } catch {
    // The story still shows the theme without storage
  }
  return <Story />
}

/**
 * Sets the site's motion from the toolbar, the way its motion script would.
 * Without it there's no `data-motion` on <html>, which the site reads as
 * reduced, so every story stood still.
 */
const withMotion: Decorator = (Story, { globals }) => {
  setReducedMotion(globals.motion === "reduce")
  return <Story />
}

const preview: Preview = {
  // Starts MSW, which stories use to mock the requests the browser makes
  loaders: [mswLoader()],
  // Storybook's framework turns every server function into a mock that
  // returns nothing. These are the answers every story starts with; a story
  // changes one with mocked(), as the Now page's stories do
  beforeEach() {
    mocked(getGitHubStats).mockResolvedValue(gitHubStats)
    mocked(getNpmStats).mockResolvedValue(npmStats)
    mocked(getListening).mockResolvedValue({ ...nowPlaying, playedAt: null })
    mocked(getReading).mockResolvedValue(reading)
    mocked(getGaming).mockResolvedValue(game)
    mocked(getGamingStats).mockResolvedValue(gamingStats)
    mocked(getPsnStats).mockResolvedValue(psnStats)
    mocked(getWatching).mockResolvedValue({ ...nowWatching, watchedAt: null })
    mocked(getPlexStats).mockResolvedValue(plexStats)
    mocked(getSpotifyStats).mockResolvedValue(spotifyStats)
    mocked(getSpotifyWrapped).mockResolvedValue(spotifyWrapped)
    mocked(getHealthStats).mockResolvedValue(healthToday)
    mocked(getHealthHistory).mockResolvedValue(healthHistory)
    mocked(getFlightStats).mockResolvedValue(flightStats)
    mocked(getCarStats).mockResolvedValue(carStats)
    mocked(getBookStats).mockResolvedValue(bookStats)
    pageError.current = undefined
  },
  // A page story that ends on the 500 page fails, with the error behind it,
  // unless showing that page is the point (`expectServerError`)
  afterEach({ parameters }) {
    if (pageError.current === undefined || parameters.expectServerError) return
    throw new Error("The page failed and showed the 500 page", {
      cause: pageError.current,
    })
  },
  decorators: [withTheme, withMotion],
  globalTypes: {
    theme: {
      description: "Site theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "dark", title: "Dark", icon: "moon" },
          { value: "light", title: "Light", icon: "sun" },
        ],
        dynamicTitle: true,
      },
    },
    motion: {
      description: "Site motion",
      toolbar: {
        title: "Motion",
        icon: "play",
        items: [
          { value: "full", title: "Full motion", icon: "play" },
          { value: "reduce", title: "Reduced motion", icon: "stop" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "dark", motion: "full" },
  parameters: {
    ...storyRouter,
    layout: "centered",
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    a11y: {
      // Any violation fails the story's test (pnpm test:stories)
      test: "error",
    },
  },
}

export default preview
