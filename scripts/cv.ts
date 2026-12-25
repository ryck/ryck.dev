/**
 * Builds the CV as a PDF from the resume's content, with Typst (cv/cv.typ):
 *
 *   pnpm cv
 *
 * The build runs it first, so the PDF always matches the resume page. It's
 * written to public/ (and kept out of git), where the page links to it.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { registerHooks } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler"
import { renderSVG } from "uqr"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
export const CV_PATH = "/ricardo-gonzalez-cv.pdf"

// The site's "@/" imports, so the CV uses the page's own code for its dates
registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context)
    const file = join(ROOT, "src", `${specifier.slice(2)}.ts`)
    return next(pathToFileURL(file).href, context)
  },
})
const { education, experience, languages, resume, skills } =
  await import("@/content/resume")
const { site, socialLinks } = await import("@/content/site")
const { groupByCompany, period } = await import("@/lib/experience")

const regions = new Intl.DisplayNames("en", { type: "region" })
const country = (code?: string) => code && regions.of(code.toUpperCase())

/** A social link as "github.ryck.dev", where it has a short address. */
const links = socialLinks
  .filter(({ label }) => label === "GitHub" || label === "LinkedIn")
  .map((link) => {
    const href = "short" in link ? link.short : link.href
    return { label: link.label, href, text: href.replace("https://", "") }
  })

const domain = new URL(site.url).host

const data = {
  name: site.name,
  url: site.url,
  domain,
  title: resume.title,
  email: resume.email,
  phone: resume.phone,
  location: resume.location,
  about: resume.about,
  links,
  // Points at the resume page, which always has the latest version
  qr: renderSVG(`${site.url}/resume`, { ecc: "M", border: 0 }),
  // Without the first two jobs, in Spain: the website keeps them
  companies: groupByCompany(
    experience.filter((role) => role.country !== "es")
  ).map((company) => ({
    name: company.name,
    url: company.url ?? null,
    // From the site root, which is Typst's root too
    logo: company.logo ? `/public${company.logo}` : null,
    now: company.now ?? null,
    closed: Boolean(company.closed),
    country: country(company.country) ?? null,
    current: !company.roles[0].end,
    roles: company.roles.map((role) => {
      const { startLabel, endLabel, length } = period(role)
      return {
        title: role.title,
        start: startLabel,
        end: endLabel ?? "Present",
        length,
        highlights: role.highlights,
        tags: role.tags ?? [],
      }
    }),
  })),
  languages,
  education: education.map((qualification) => ({
    ...qualification,
    country: country(qualification.country),
  })),
  skills: skills.map(({ name, items, wide }) => ({
    name,
    items,
    wide: Boolean(wide),
  })),
}

const compiler = NodeCompiler.create({
  workspace: ROOT,
  fontArgs: [{ fontPaths: [join(ROOT, "cv/fonts")] }],
})
const compiled = compiler.compile({
  mainFilePath: join(ROOT, "cv/cv.typ"),
  inputs: { data: JSON.stringify(data) },
})
const document = compiled.result
if (!document || compiled.hasError()) {
  compiled.printDiagnostics()
  process.exit(1)
}
compiled.printDiagnostics()

const out = join(ROOT, "public", CV_PATH)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, compiler.pdf(document))
console.log(`CV: wrote public${CV_PATH}`)
