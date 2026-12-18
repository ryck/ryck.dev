/**
 * Records the home page's share card as `public/og-home.gif` and
 * `public/og-home.mp4`, from og-home.html: `whoami` types itself out, then the
 * name and role appear. The MP4 is for apps that only animate `og:video`, like
 * Telegram. Other pages keep their still cards from src/routes/og.tsx.
 *
 * Run after changing the template, the name or the role:
 *   pnpm og:home
 *
 * Needs Playwright's Chromium and ffmpeg on PATH.
 */
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

const HERE = dirname(fileURLToPath(import.meta.url))
const FONTS = resolve(HERE, "../node_modules/@fontsource")
const GIF = resolve(HERE, "../public/og-home.gif")
const MP4 = resolve(HERE, "../public/og-home.mp4")

const html = readFileSync(resolve(HERE, "og-home.html"), "utf8")
  .replace(
    "FONT_INTER_400",
    `file://${FONTS}/inter/files/inter-latin-400-normal.woff2`
  )
  .replace(
    "FONT_INTER_600",
    `file://${FONTS}/inter/files/inter-latin-600-normal.woff2`
  )
  .replace(
    "FONT_MONO_500",
    `file://${FONTS}/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2`
  )

const dir = mkdtempSync(join(tmpdir(), "og-home-"))
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  // From a file, so the template can load the fonts from node_modules
  const resolved = join(dir, "og-home.html")
  writeFileSync(resolved, html)
  await page.goto(`file://${resolved}`, { waitUntil: "networkidle" })
  await page.evaluate(() => document.fonts.ready)

  const { command, lines } = await page.evaluate(() => ({
    command: document.getElementById("cmd")!.textContent ?? "",
    lines: document.querySelectorAll("#out > div").length,
  }))
  // [characters typed, lines shown, seconds held]. The finished card comes
  // first, as X and some other sites show only the first frame
  const plan: Array<[number, number, number]> = [
    [command.length, lines, 2.5],
    [0, 0, 0.6],
  ]
  for (let typed = 1; typed <= command.length; typed++) {
    plan.push([typed, 0, typed === command.length ? 0.5 : 0.12])
  }
  for (let shown = 1; shown <= lines; shown++) {
    plan.push([command.length, shown, shown === lines ? 0.6 : 0.3])
  }

  const list: Array<string> = []
  // One page draws every frame, so each is set and captured in turn
  /* oxlint-disable no-await-in-loop */
  for (const [index, [typed, shown, seconds]] of plan.entries()) {
    await page.evaluate(
      (state) => {
        document.getElementById("cmd")!.textContent = state.command.slice(
          0,
          state.typed
        )
        // The cursor waits after the command until the output starts
        document.getElementById("cursor")!.hidden = state.shown > 0
        // Hidden, not removed, so nothing moves as the lines appear
        for (const [i, line] of document
          .querySelectorAll<HTMLElement>("#out > div")
          .entries()) {
          line.style.visibility = i < state.shown ? "" : "hidden"
        }
      },
      { command, typed, shown }
    )
    const file = join(dir, `${index}.png`)
    await page.screenshot({ path: file })
    list.push(`file '${file}'`, `duration ${seconds}`)
  }
  /* oxlint-enable no-await-in-loop */
  // The concat demuxer ignores the last duration unless the file repeats
  list.push(list.at(-2)!)
  const input = join(dir, "frames.txt")
  writeFileSync(input, list.join("\n"))
  const concat = [
    "-v",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    input,
  ]
  execFileSync("ffmpeg", [
    ...concat,
    "-vf",
    "split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5",
    "-loop",
    "0",
    GIF,
  ])
  execFileSync("ffmpeg", [
    ...concat,
    "-fps_mode",
    "cfr",
    "-r",
    "30",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-an",
    MP4,
  ])
  console.log(`Wrote ${GIF} and ${MP4}`)
} finally {
  await browser.close()
  rmSync(dir, { recursive: true })
}
