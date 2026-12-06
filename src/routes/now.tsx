import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import {
  NowLoading,
  Nothing,
  POLL_INTERVAL,
  Status,
} from "@/components/now-item"
import { ListeningCard } from "@/components/now-playing"
import { WatchingCard } from "@/components/now-watching"
import { TerminalSection } from "@/components/terminal"
import { site } from "@/content/site"
import { shareMeta } from "@/lib/og"
import { getWatching } from "@/lib/plex"
import { getListening } from "@/lib/spotify"

const description =
  "What I'm listening to and watching right now, or the last thing I did."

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
  // Fetched after load, like the home page's cards, so Spotify and Plex never
  // slow down the page. Polling pauses while the tab is hidden
  const listening = useQuery({
    queryKey: ["spotify", "listening"],
    queryFn: () => getListening(),
    refetchInterval: POLL_INTERVAL,
  })
  const watching = useQuery({
    queryKey: ["plex", "watching"],
    queryFn: () => getWatching(),
    refetchInterval: POLL_INTERVAL,
  })

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Now</h1>
        <p className="text-base text-muted-foreground">
          What I'm listening to and watching, live from Spotify and Plex. When
          nothing's on, it's the last thing I played.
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
    </main>
  )
}
