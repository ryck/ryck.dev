import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import {
  NowLoading,
  Nothing,
  POLL_INTERVAL,
  Status,
} from "@/components/now-item"
import { GamingCard } from "@/components/now-gaming"
import { ListeningCard } from "@/components/now-playing"
import { ReadingCard, isReadingNow } from "@/components/now-reading"
import { WatchingCard } from "@/components/now-watching"
import { TerminalSection } from "@/components/terminal"
import { site } from "@/content/site"
import { getReading } from "@/lib/hardcover"
import { shareMeta } from "@/lib/og"
import { getWatching } from "@/lib/plex"
import { getGaming } from "@/lib/psn"
import { getListening } from "@/lib/spotify"

const description =
  "What I'm listening to, watching, reading and playing right now, or the last thing I finished."

export const Route = createFileRoute("/now")({
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Now",
        description,
        meta: "ryck.dev/now",
        path: "/now",
      }),
      { title: `Now - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  component: Now,
})

function Now() {
  // Fetched after load, like the home page's cards, so Spotify, Plex, Hardcover and PSN never
  // slow down the page. Polling pauses while the tab is hidden
  const listening = useQuery({
    queryKey: ["spotify", "listening"],
    queryFn: () => getListening(),
    refetchInterval: POLL_INTERVAL,
  })
  const reading = useQuery({
    queryKey: ["hardcover", "reading"],
    queryFn: () => getReading(),
    refetchInterval: POLL_INTERVAL,
  })
  // As of the last check, so it updates with each one
  const readingNow =
    !!reading.data && isReadingNow(reading.data, reading.dataUpdatedAt)
  const watching = useQuery({
    queryKey: ["plex", "watching"],
    queryFn: () => getWatching(),
    refetchInterval: POLL_INTERVAL,
  })
  const gaming = useQuery({
    queryKey: ["psn", "gaming"],
    queryFn: () => getGaming(),
    refetchInterval: POLL_INTERVAL,
  })

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Now</h1>
        <p className="text-base text-muted-foreground">
          What I'm listening to, watching, reading and playing, live from
          Spotify, Plex, my Kindle and my PS5. When nothing's on, it's the last
          thing I finished.
        </p>
      </section>

      <TerminalSection
        label="Listening"
        command="spotify --now-playing"
        className="pt-8"
        action={
          listening.data && (
            <Status verb="Last played" date={listening.data.playedAt} />
          )
        }
      >
        {listening.isPending ? (
          <NowLoading media="size-16" />
        ) : listening.data ? (
          <ListeningCard
            track={listening.data}
            playedAt={listening.data.playedAt}
            since={listening.dataUpdatedAt}
          />
        ) : (
          <Nothing>Spotify isn't answering right now.</Nothing>
        )}
      </TerminalSection>

      <TerminalSection
        label="Watching"
        command="plex --now-watching"
        className="pt-14"
        action={
          watching.data && (
            <Status verb="Last watched" date={watching.data.watchedAt} />
          )
        }
      >
        {watching.isPending ? (
          <NowLoading media="h-24 w-16" />
        ) : watching.data ? (
          <WatchingCard
            show={watching.data}
            watchedAt={watching.data.watchedAt}
          />
        ) : (
          <Nothing>Plex isn't answering right now.</Nothing>
        )}
      </TerminalSection>

      <TerminalSection
        label="Reading"
        command="hardcover --now-reading"
        className="pt-14"
        action={
          reading.data && (
            <Status
              verb={reading.data.finishedAt ? "Finished" : "Last read"}
              date={
                readingNow
                  ? null
                  : (reading.data.finishedAt ?? reading.data.readAt)
              }
            />
          )
        }
      >
        {reading.isPending ? (
          <NowLoading media="h-24 w-16" />
        ) : reading.data ? (
          <ReadingCard book={reading.data} live={readingNow} />
        ) : (
          <Nothing>Hardcover isn't answering right now.</Nothing>
        )}
      </TerminalSection>

      <TerminalSection
        label="Playing"
        command="playstation --now-playing"
        className="pt-14"
      >
        {gaming.isPending ? (
          <NowLoading media="size-16" />
        ) : gaming.data ? (
          <GamingCard game={gaming.data} />
        ) : (
          <Nothing>PlayStation isn't answering right now.</Nothing>
        )}
      </TerminalSection>
    </main>
  )
}
