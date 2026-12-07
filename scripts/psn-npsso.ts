/**
 * Swaps in a new PlayStation NPSSO when the old one runs out, about every two
 * months: here in .env.local, and in production on Vercel, then redeploys.
 *
 *   pnpm psn:npsso
 *
 * It opens Sony's page in your browser, where you're logged in to
 * playstation.com, and reads the token from the clipboard once you've copied
 * it, so it's never typed or printed.
 */
import { execFileSync, spawnSync } from "node:child_process"
import { readFile, writeFile } from "node:fs/promises"
import { createInterface } from "node:readline/promises"
import {
  exchangeAccessCodeForAuthTokens,
  exchangeNpssoForAccessCode,
} from "psn-api"

const ENV_FILE = ".env.local"
const NAME = "PSN_NPSSO"
const PAGE = "https://ca.account.sony.com/api/v1/ssocookie"

execFileSync("open", [PAGE])
const prompt = createInterface({ input: process.stdin, output: process.stdout })
await prompt.question(
  "Copy the npsso value from the page, then press Enter.\n" +
    'If it says "invalid_grant", sign in at https://www.playstation.com in that browser first, then reload it. '
)
prompt.close()

// The page shows {"npsso":"…"}; either the whole thing or the value will do
const copied = execFileSync("pbpaste", { encoding: "utf8" }).trim()
// It's a login, so it doesn't stay on the clipboard
execFileSync("pbcopy", { input: "" })
let npsso: string | undefined = copied
if (copied.startsWith("{")) {
  const page = JSON.parse(copied) as { npsso?: string; error?: string }
  // Sony answers with an error, not a login page, when you're signed out
  if (page.error) {
    console.error(
      "That's Sony saying you're signed out. Sign in at https://www.playstation.com in the same browser, reload the page, and run this again."
    )
    process.exit(1)
  }
  npsso = page.npsso
}
if (!npsso || /\s/.test(npsso)) {
  console.error("That doesn't look like an NPSSO. Copy just the npsso value.")
  process.exit(1)
}

try {
  await exchangeAccessCodeForAuthTokens(await exchangeNpssoForAccessCode(npsso))
} catch {
  console.error("Sony refused it. Log in to playstation.com again and retry.")
  process.exit(1)
}
console.log("✓ Sony accepted it")

const env = await readFile(ENV_FILE, "utf8").catch(() => "")
const line = `${NAME}=${npsso}`
const pattern = new RegExp(`^${NAME}=.*$`, "m")
await writeFile(
  ENV_FILE,
  pattern.test(env)
    ? env.replace(pattern, () => line)
    : `${env}${env.endsWith("\n") || !env ? "" : "\n"}${line}\n`
)
console.log(`✓ Saved in ${ENV_FILE}`)

// From stdin, so the token isn't in the command line for `ps` to see
const update = spawnSync(
  "vercel",
  [
    "env",
    "update",
    NAME,
    "--environment",
    "production",
    "--sensitive",
    "--yes",
  ],
  { input: npsso, stdio: ["pipe", "ignore", "inherit"] }
)
if (update.status !== 0) {
  console.error("Vercel didn't take it; the redeploy is skipped.")
  process.exit(1)
}
console.log("✓ Updated on Vercel")

// A variable only reaches the site with a new deployment
const { deployments } = JSON.parse(
  execFileSync("vercel", ["list", "--environment", "production", "--json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  })
) as { deployments: Array<{ url: string; state: string }> }
const live = deployments.find(({ state }) => state === "READY")
if (!live) {
  console.error("No live deployment to redeploy; the next push will use it.")
  process.exit(1)
}
execFileSync("vercel", ["redeploy", live.url, "--no-wait"], {
  stdio: ["ignore", "ignore", "inherit"],
})
console.log("✓ Redeploying production, live in about a minute")
