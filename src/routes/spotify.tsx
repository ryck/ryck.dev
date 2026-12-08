import { createFileRoute } from "@tanstack/react-router"
import {
  AudioLinesIcon,
  CalendarClockIcon,
  ClockIcon,
  DiscAlbumIcon,
  HistoryIcon,
  HourglassIcon,
  ListMusicIcon,
  MicVocalIcon,
  RepeatIcon,
  ShieldAlertIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react"
import { useMemo } from "react"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import {
  ArtistSongsChart,
  DecadesChart,
  HoursOfDayChart,
  LengthsChart,
  PeriodsChart,
} from "@/components/spotify-charts"
import { Stat, TopList } from "@/components/stat-cards"
import { TerminalSection, slug } from "@/components/terminal"
import { Badge } from "@/components/ui/badge"
import { site } from "@/content/site"
import { shareMeta } from "@/lib/og"
import { getSpotifyWrapped } from "@/lib/spotify"
import type { SpotifyTopTrack, SpotifyWrapped } from "@/lib/spotify"

const description =
  "My year in music, Wrapped style: top songs, artists and albums, decades, song lengths and when I listen, from Spotify."

export const Route = createFileRoute("/spotify")({
  loader: async () => ({ wrapped: await getSpotifyWrapped() }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Spotify",
        description,
        meta: "ryck.dev/spotify",
        path: "/spotify",
      }),
      { title: `Spotify - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Spotify,
})

/** 213 seconds as "3:33". */
function minutesAndSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/**
 * A name as big as the card's other numbers when it's short, and smaller the
 * longer it is, so most fit whole. 100cqi is the card's width; a character of
 * the semibold text is about 0.6 of its size. Past the smallest size, the
 * ellipsis takes over.
 */
function FittedName({ name }: { name: string }) {
  return (
    <span
      className="block truncate leading-tight"
      style={{
        fontSize: `clamp(1rem, calc(100cqi / ${(name.length * 0.6).toFixed(1)}), 1.875rem)`,
      }}
    >
      {name}
    </span>
  )
}

/** A song as the top 10s show it. */
function songItem(song: SpotifyTopTrack) {
  return {
    key: song.url,
    title: song.title,
    description: song.artists,
    url: song.url,
    image: song.albumArt,
  }
}

function Overview({ wrapped }: { wrapped: SpotifyWrapped }) {
  const [topArtist] = wrapped.topArtists
  return (
    <TerminalSection
      label="Overview"
      command="spotify wrapped"
      className="pt-8"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          index={0}
          label="Songs"
          icon={ListMusicIcon}
          value={wrapped.songs}
        />
        <Stat
          index={1}
          label="Artists"
          icon={UsersIcon}
          value={wrapped.artists}
        />
        <Stat
          index={2}
          label="Albums in top 500"
          icon={DiscAlbumIcon}
          value={wrapped.albums}
        />
        <Stat
          index={3}
          label="Top 500, back to back"
          icon={HourglassIcon}
          value={wrapped.hours}
          unit="h"
        />
        {topArtist && (
          <Stat
            index={4}
            label="Top artist"
            icon={MicVocalIcon}
            value={<FittedName name={topArtist.name} />}
          />
        )}
        <Stat
          index={5}
          label="Average song"
          icon={ClockIcon}
          value={minutesAndSeconds(wrapped.averageLength)}
        />
        {wrapped.oldest && (
          <Stat
            index={6}
            label="Oldest song"
            icon={HistoryIcon}
            value={String(wrapped.oldest.year)}
            action={
              <Badge className="max-w-24 @max-[11rem]/card-header:hidden">
                <span className="truncate">{wrapped.oldest.title}</span>
              </Badge>
            }
          />
        )}
        <Stat
          index={7}
          label="Explicit"
          icon={ShieldAlertIcon}
          value={wrapped.explicit}
          unit="%"
        />
      </div>
    </TerminalSection>
  )
}

function Music({ wrapped }: { wrapped: SpotifyWrapped }) {
  return (
    <TerminalSection
      label="Music"
      command="spotify songs --stats"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <DecadesChart index={0} decades={wrapped.decades} />
          <LengthsChart index={1} lengths={wrapped.lengths} />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <TopList
            title="Top songs"
            icon={ListMusicIcon}
            items={wrapped.topSongs.map(songItem)}
          />
          <TopList
            title="On repeat"
            icon={RepeatIcon}
            items={wrapped.onRepeat.map(songItem)}
          />
          {wrapped.rising.length > 0 && (
            <TopList
              title="Rising"
              icon={TrendingUpIcon}
              items={wrapped.rising.map(songItem)}
            />
          )}
        </div>
      </div>
    </TerminalSection>
  )
}

function Artists({ wrapped }: { wrapped: SpotifyWrapped }) {
  return (
    <TerminalSection
      label="Artists"
      command="spotify artists --stats"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <ArtistSongsChart index={0} artists={wrapped.artistSongs} />
          <PeriodsChart index={1} periods={wrapped.periods} />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <TopList
            title="Top artists"
            icon={MicVocalIcon}
            items={wrapped.topArtists.map((artist) => ({
              key: artist.url,
              title: artist.name,
              url: artist.url,
              image: artist.image,
            }))}
          />
          <TopList
            title="Albums with the most songs"
            icon={DiscAlbumIcon}
            items={wrapped.topAlbums.map((album) => ({
              key: album.url,
              title: album.name,
              description: `${album.artists} · ${album.songs} songs`,
              url: album.url,
              image: album.image,
            }))}
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Lately({ wrapped }: { wrapped: SpotifyWrapped }) {
  return (
    <TerminalSection
      label="Lately"
      command="spotify recent --limit 50"
      className="pt-12"
    >
      <div className="grid gap-3 md:grid-cols-3">
        <HoursOfDayChart
          index={0}
          hours={wrapped.hoursOfDay}
          className="md:col-span-2"
        />
        <TopList
          title="Recently played"
          icon={AudioLinesIcon}
          items={wrapped.recent.map((song) => ({
            ...songItem(song),
            key: `${song.url}-${song.playedAt}`,
            playedAt: song.playedAt,
          }))}
        />
      </div>
    </TerminalSection>
  )
}

function Spotify() {
  const { wrapped } = Route.useLoaderData()
  const sections = useMemo(
    () =>
      (wrapped ? ["Overview", "Music", "Artists", "Lately"] : []).map(
        (title) => ({ id: slug(title), title })
      ),
    [wrapped]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Spotify</h1>
        <p className="text-base text-muted-foreground">
          My year in music, Wrapped style. Spotify only shares its rankings for
          about the last 12 months, so that's the year. The charts and averages
          are from my top 500 songs.
        </p>
      </section>

      {wrapped && wrapped.songs > 0 ? (
        <>
          <PageContentsBar {...contents} />
          <PageContentsBody {...contents}>
            <Overview wrapped={wrapped} />
            <Music wrapped={wrapped} />
            <Artists wrapped={wrapped} />
            <Lately wrapped={wrapped} />
          </PageContentsBody>
        </>
      ) : (
        <p className="flex items-center gap-2 pt-8 text-muted-foreground">
          <CalendarClockIcon aria-hidden="true" className="size-4" />
          Spotify numbers are unavailable right now.
        </p>
      )}
    </main>
  )
}
