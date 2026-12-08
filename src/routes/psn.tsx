import { createFileRoute } from "@tanstack/react-router"
import type { Format } from "@number-flow/react"
import {
  AwardIcon,
  CalendarClockIcon,
  ChartPieIcon,
  Gamepad2Icon,
  HistoryIcon,
  HourglassIcon,
  MedalIcon,
  PlayIcon,
  RepeatIcon,
  SparklesIcon,
  TimerIcon,
  TrophyIcon,
} from "lucide-react"
import { useMemo } from "react"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import {
  ConsolesChart,
  GenresChart,
  HoursAndTrophiesChart,
  ProgressChart,
  TrophyTypesChart,
  YearsChart,
} from "@/components/psn-charts"
import { Stat, TopList } from "@/components/stat-cards"
import { TerminalSection, slug } from "@/components/terminal"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { Meter, MeterLabel, MeterValue } from "@/components/ui/meter"
import { site } from "@/content/site"
import { shareMeta } from "@/lib/og"
import { getPsnStats } from "@/lib/psn"
import type { PlayedGame, PsnStats } from "@/lib/psn"

const description =
  "Everything PlayStation knows about my gaming: hours, games, genres, sessions and trophies, with charts and top 10s."

export const Route = createFileRoute("/psn")({
  loader: async () => ({ stats: await getPsnStats() }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "PlayStation",
        description,
        meta: "ryck.dev/psn",
        path: "/psn",
      }),
      { title: `PlayStation - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Psn,
})

const grouped = new Intl.NumberFormat("en-GB")
const oneDecimal: Format = { maximumFractionDigits: 1 }
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

/** A game as the top 10s show it. */
function gameItem(game: PlayedGame, detail: string) {
  return {
    // With when, as PSN can list a game twice, under two of its title IDs
    key: `${game.url}-${game.console}-${game.playedAt}`,
    title: game.title,
    description: `${game.console} · ${detail}`,
    url: game.url,
    image: game.cover,
    playedAt: game.playedAt,
  }
}

const storeSearch = (title: string) =>
  `https://store.playstation.com/search/${encodeURIComponent(title)}`

function Overview({ stats }: { stats: PsnStats }) {
  const { platinum, gold, silver, bronze } = stats.trophies
  return (
    <TerminalSection label="Overview" command="psn summary" className="pt-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          index={0}
          label="Played"
          icon={HourglassIcon}
          value={stats.hours}
          unit="h"
          action={
            <Badge className="@max-[11rem]/card-header:hidden">
              Since {stats.since}
            </Badge>
          }
        />
        <Stat index={1} label="Games" icon={Gamepad2Icon} value={stats.games} />
        <Stat
          index={2}
          label="Sessions"
          icon={PlayIcon}
          value={stats.sessions}
        />
        <Stat
          index={3}
          label="Average session"
          icon={TimerIcon}
          value={stats.hours / (stats.sessions || 1)}
          format={oneDecimal}
          unit="h"
        />
        <Stat
          index={4}
          label="Trophy level"
          icon={MedalIcon}
          value={stats.trophyLevel}
          action={
            <Badge className="@max-[11rem]/card-header:hidden">
              {stats.levelProgress}% to {stats.trophyLevel + 1}
            </Badge>
          }
        />
        <Stat
          index={5}
          label="Trophies"
          icon={TrophyIcon}
          value={platinum + gold + silver + bronze}
        />
        <Stat index={6} label="Platinums" icon={AwardIcon} value={platinum} />
        <Stat
          index={7}
          label="Average completion"
          icon={ChartPieIcon}
          value={stats.completion}
          unit="%"
        />
      </div>
    </TerminalSection>
  )
}

function Games({ stats }: { stats: PsnStats }) {
  return (
    <TerminalSection label="Games" command="psn games" className="pt-12">
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <YearsChart index={0} years={stats.years} />
          <ConsolesChart index={1} consoles={stats.consoles} />
        </div>
        <GenresChart index={2} genres={stats.genres} />
        <div className="grid gap-3 md:grid-cols-3">
          <TopList
            title="Most played"
            icon={TimerIcon}
            items={stats.mostPlayed.map((game) =>
              gameItem(game, `${grouped.format(game.hours)}h`)
            )}
          />
          <TopList
            title="Most sessions"
            icon={RepeatIcon}
            items={stats.mostSessions.map((game) =>
              gameItem(game, `${grouped.format(game.sessions)} sessions`)
            )}
          />
          <TopList
            title="Recently played"
            icon={HistoryIcon}
            items={stats.recent.map((game) =>
              gameItem(game, `${grouped.format(game.hours)}h`)
            )}
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Trophies({ stats }: { stats: PsnStats }) {
  return (
    <TerminalSection label="Trophies" command="psn trophies" className="pt-12">
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <TrophyTypesChart index={0} trophies={stats.trophies} />
          <ProgressChart index={1} progress={stats.progress} />
        </div>
        {stats.hoursAndTrophies.length > 0 && (
          <HoursAndTrophiesChart index={2} games={stats.hoursAndTrophies} />
        )}
        <div className="grid gap-3 md:grid-cols-3">
          <Card data-reveal>
            <CardHeader>
              <CardDescription className="flex items-center gap-1.5">
                <TrophyIcon aria-hidden="true" className="size-3.5" />
                Almost platinum
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {stats.almostDone.map(({ title, progress }) => (
                <Meter
                  key={title}
                  value={progress}
                  getAriaValueText={() => `${progress}% of the trophies`}
                >
                  <MeterLabel className="truncate">{title}</MeterLabel>
                  <MeterValue>{() => `${progress}%`}</MeterValue>
                </Meter>
              ))}
            </CardContent>
          </Card>
          <TopList
            title="Latest trophies"
            icon={SparklesIcon}
            verb="Earned"
            items={stats.latestTrophies.map((trophy) => ({
              key: `${trophy.game}-${trophy.name}-${trophy.earnedAt}`,
              title: trophy.name,
              // The rarer the trophy, the fewer players have it
              description: `${trophy.rarity}% · ${trophy.type} · ${trophy.game}`,
              url: storeSearch(trophy.game),
              image: trophy.icon || null,
              playedAt: trophy.earnedAt,
            }))}
          />
          {stats.platinums.length > 0 && (
            <TopList
              title="Platinums"
              icon={AwardIcon}
              verb="Earned"
              items={stats.platinums.map((game) => ({
                key: game.title,
                title: game.title,
                description: fullDate.format(new Date(game.earnedAt)),
                url: storeSearch(game.title),
                image: game.icon || null,
                playedAt: game.earnedAt,
              }))}
            />
          )}
        </div>
      </div>
    </TerminalSection>
  )
}

function Psn() {
  const { stats } = Route.useLoaderData()
  const sections = useMemo(
    () =>
      (stats ? ["Overview", "Games", "Trophies"] : []).map((title) => ({
        id: slug(title),
        title,
      })),
    [stats]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">PlayStation</h1>
        <p className="text-base text-muted-foreground">
          Everything my PlayStation knows about the games I play, updated every
          hour.
        </p>
      </section>

      {stats && stats.games > 0 ? (
        <>
          <PageContentsBar {...contents} />
          <PageContentsBody {...contents}>
            <Overview stats={stats} />
            <Games stats={stats} />
            <Trophies stats={stats} />
          </PageContentsBody>
        </>
      ) : (
        <p className="flex items-center gap-2 pt-8 text-muted-foreground">
          <CalendarClockIcon aria-hidden="true" className="size-4" />
          PlayStation numbers are unavailable right now.
        </p>
      )}
    </main>
  )
}
