import {
  CalendarRangeIcon,
  ClockIcon,
  MicVocalIcon,
  RulerIcon,
  SunMoonIcon,
} from "lucide-react"
import { useMemo } from "react"
import { ColumnChart, RowChart } from "@/components/bar-charts"
import type { SpotifyWrapped } from "@/lib/spotify"

// '90s rather than 1990s, so a century of decades fits on a phone
const shortDecade = (decade: string) => `’${decade.slice(2)}`

export function DecadesChart({
  decades,
  index,
}: {
  decades: SpotifyWrapped["decades"]
  index: number
}) {
  const rows = useMemo(
    () => decades.map(({ decade, songs }) => ({ label: decade, value: songs })),
    [decades]
  )
  return (
    <ColumnChart
      rows={rows}
      title="Songs by decade"
      icon={CalendarRangeIcon}
      index={index}
      unit="song"
      tick={shortDecade}
      ariaLabel="Songs by the decade they came out"
    />
  )
}

const minutesTick = (minutes: string) => `${minutes}m`

export function LengthsChart({
  lengths,
  index,
}: {
  lengths: SpotifyWrapped["lengths"]
  index: number
}) {
  const rows = useMemo(
    () =>
      lengths.map(({ minutes, songs }) => ({
        label: minutes,
        value: songs,
      })),
    [lengths]
  )
  return (
    <ColumnChart
      rows={rows}
      title="Songs by length"
      icon={RulerIcon}
      index={index}
      unit="song"
      tick={minutesTick}
      axisLabel="Minutes long"
      ariaLabel="Songs by how many minutes long they are"
    />
  )
}

export function ArtistSongsChart({
  artists,
  index,
}: {
  artists: SpotifyWrapped["artistSongs"]
  index: number
}) {
  const rows = useMemo(
    () => artists.map(({ name, songs }) => ({ label: name, value: songs })),
    [artists]
  )
  return (
    <RowChart
      rows={rows}
      title="Most songs"
      icon={MicVocalIcon}
      index={index}
      unit="song"
      ariaLabel="The artists with the most songs in the top 500"
    />
  )
}

export function PeriodsChart({
  periods,
  index,
}: {
  periods: SpotifyWrapped["periods"]
  index: number
}) {
  const rows = useMemo(
    () => periods.map(({ name, songs }) => ({ label: name, value: songs })),
    [periods]
  )
  return (
    <RowChart
      rows={rows}
      title="Different songs"
      icon={ClockIcon}
      index={index}
      unit="song"
      ariaLabel="Different songs played in the last 4 weeks, 6 months and 12 months"
    />
  )
}

// Every third hour, so a day's labels fit on a phone
const hourTick = (hour: string) => (Number(hour) % 3 === 0 ? hour : "")

export function HoursOfDayChart({
  hours,
  index,
  className,
}: {
  hours: SpotifyWrapped["hoursOfDay"]
  index: number
  className?: string
}) {
  const rows = useMemo(
    () => hours.map(({ hour, plays }) => ({ label: hour, value: plays })),
    [hours]
  )
  return (
    <ColumnChart
      rows={rows}
      title="Time of day"
      icon={SunMoonIcon}
      index={index}
      unit="play"
      tick={hourTick}
      axisLabel="Hour, London time"
      ariaLabel="The last 50 plays by the hour they started"
      className={className}
    />
  )
}
