import { createFileRoute } from "@tanstack/react-router"
import {
  BatteryMediumIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CarIcon,
  GaugeIcon,
  RouteIcon,
  RulerIcon,
  SnowflakeIcon,
  SunMoonIcon,
  ThermometerIcon,
  TimerIcon,
  ZapIcon,
} from "lucide-react"
import { useMemo } from "react"
import { ColumnChart, RowChart } from "@/components/bar-charts"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import { Stat } from "@/components/stat-cards"
import { TerminalSection, slug } from "@/components/terminal"
import { Unavailable } from "@/components/unavailable"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { car } from "@/content/car"
import { site } from "@/content/site"
import { getCarStats } from "@/lib/car"
import type { CarStats } from "@/lib/car"
import { shareMeta } from "@/lib/og"

const description =
  "How I drive, from the car's own computer: distance, time behind the wheel, when I drive, speeds, revs and the engine."

export const Route = createFileRoute("/stats/car")({
  loader: async () => ({ stats: await getCarStats() }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Car",
        description,
        meta: "ryck.dev/stats/car",
        path: "/stats/car",
      }),
      { title: `Car - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  headers: () => ({
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  component: Car,
})

const grouped = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 })
const kilometres = (km: number) => `${grouped.format(km)} km`
const minutes = (value: number) => `${grouped.format(value)} min`
// Every third hour, so a day's labels fit on a phone
const hourTick = (hour: string) => (Number(hour) % 3 === 0 ? hour : "")

function TheCar() {
  return (
    <TerminalSection label="The car" command="obd info" className="pt-12">
      <Card data-reveal className="gap-4 px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="text-lg font-semibold">{car.name}</h3>
          <Badge>{car.year}</Badge>
          <Badge variant="outline">{car.colour}</Badge>
          <span className="basis-full text-sm text-muted-foreground">
            {car.engine}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-5">
          {car.specs.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                {label}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </TerminalSection>
  )
}

function Overview({ stats }: { stats: CarStats }) {
  return (
    <TerminalSection label="Overview" command="obd trips" className="pt-12">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          index={0}
          label="Trips"
          icon={CarIcon}
          value={stats.trips}
          action={
            <Badge className="@max-[11rem]/card-header:hidden">
              Since {stats.since}
            </Badge>
          }
        />
        <Stat
          index={1}
          label="Distance"
          icon={RouteIcon}
          value={stats.distanceKm}
          // Tenths only while they matter
          format={{ maximumFractionDigits: stats.distanceKm < 100 ? 1 : 0 }}
          unit="km"
        />
        <Stat
          index={2}
          label="Behind the wheel"
          icon={TimerIcon}
          value={stats.drivingHours}
          format={{ maximumFractionDigits: 1 }}
          unit="h"
        />
        <Stat
          index={3}
          label="Average trip"
          icon={RulerIcon}
          value={stats.avgTripKm}
          format={{ maximumFractionDigits: 1 }}
          unit="km"
          note={`${stats.avgTripMinutes} min`}
        />
      </div>
    </TerminalSection>
  )
}

function When({ stats }: { stats: CarStats }) {
  return (
    <TerminalSection
      label="When"
      command="obd trips --by date"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <ColumnChart
          index={0}
          rows={stats.months}
          title="Distance each month"
          icon={CalendarIcon}
          unit="km"
          format={kilometres}
          ariaLabel="Kilometres driven in each of the last 12 months"
        />
        <div className="grid gap-3 md:grid-cols-2">
          <ColumnChart
            index={1}
            rows={stats.weekdays}
            title="By day of the week"
            icon={CalendarDaysIcon}
            unit="trip"
            ariaLabel="Trips by the day of the week they started"
          />
          <ColumnChart
            index={2}
            rows={stats.hours}
            title="Time of day"
            icon={SunMoonIcon}
            unit="trip"
            tick={hourTick}
            axisLabel="Hour the trip started"
            ariaLabel="Trips by the hour they started, UK time"
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Driving({ stats }: { stats: CarStats }) {
  return (
    <TerminalSection
      label="How I drive"
      command="obd stats --by speed"
      className="pt-12"
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat
            index={0}
            label="Average speed"
            icon={GaugeIcon}
            value={stats.avgSpeedKmh}
            format={{ maximumFractionDigits: 0 }}
            unit="km/h"
          />
          {stats.topSpeedKmh !== null && (
            <Stat
              index={1}
              label="Top speed"
              icon={ZapIcon}
              value={stats.topSpeedKmh}
              unit="km/h"
            />
          )}
          {stats.maxRpm !== null && (
            <Stat
              index={2}
              label="Highest revs"
              icon={GaugeIcon}
              value={stats.maxRpm}
              unit="rpm"
            />
          )}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <RowChart
            index={0}
            rows={stats.speedBands}
            title="Time at each speed"
            icon={GaugeIcon}
            unit="min"
            format={minutes}
            ariaLabel="Minutes spent in each band of speed, in km/h"
          />
          <RowChart
            index={1}
            rows={stats.rpmBands}
            title="Time at each engine speed"
            icon={GaugeIcon}
            unit="min"
            format={minutes}
            ariaLabel="Minutes spent in each band of engine speed, in rpm"
          />
        </div>
      </div>
    </TerminalSection>
  )
}

function Engine({ stats }: { stats: CarStats }) {
  const battery =
    stats.batteryMinV !== null && stats.batteryMaxV !== null
      ? `${stats.batteryMinV.toFixed(1)}–${stats.batteryMaxV.toFixed(1)}`
      : null
  return (
    <TerminalSection
      label="Engine"
      command="obd stats --by engine"
      className="pt-12"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.warmUpMinutes !== null && (
          <Stat
            index={0}
            label="Warm-up"
            icon={SnowflakeIcon}
            value={stats.warmUpMinutes}
            format={{ maximumFractionDigits: 1 }}
            unit="min"
            note={`To 80°C, the median of ${stats.coldStarts} cold ${stats.coldStarts === 1 ? "start" : "starts"}`}
          />
        )}
        {stats.maxCoolantC !== null && (
          <Stat
            index={1}
            label="Hottest coolant"
            icon={ThermometerIcon}
            value={stats.maxCoolantC}
            unit="°C"
          />
        )}
        {battery && (
          <Stat
            index={2}
            label="Battery"
            icon={BatteryMediumIcon}
            value={battery}
            unit="V"
            note="Lowest and highest while driving"
          />
        )}
      </div>
    </TerminalSection>
  )
}

function Car() {
  const { stats } = Route.useLoaderData()
  const sections = useMemo(
    () =>
      (stats
        ? ["The car", "Overview", "When", "How I drive", "Engine"]
        : ["The car"]
      ).map((title) => ({ id: slug(title), title })),
    [stats]
  )
  const contents = usePageContents(sections)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">Car</h1>
        <p className="text-base text-muted-foreground">
          How I drive my {car.name.replace("Volkswagen ", "")}, from its own
          computer, read by the OpenOBD app at the end of each trip. Totals
          only: no routes, and no times for any one trip.
        </p>
      </section>

      <PageContentsBar {...contents} />
      <PageContentsBody {...contents}>
        <TheCar />
        {stats ? (
          <>
            <Overview stats={stats} />
            <When stats={stats} />
            <Driving stats={stats} />
            <Engine stats={stats} />
          </>
        ) : (
          <Unavailable source="OpenOBD" className="py-16" />
        )}
      </PageContentsBody>
    </main>
  )
}
