import { createFileRoute } from "@tanstack/react-router"
import {
  ClockIcon,
  ContactRoundIcon,
  FileTextIcon,
  MailIcon,
  MapPinIcon,
  SendIcon,
} from "lucide-react"
import { cn } from "cn"
import { CopyButton } from "@/components/copy-button"
import { LocalTime } from "@/components/local-time"
import { QrFlip } from "@/components/qr-flip"
import {
  PageContentsBar,
  PageContentsBody,
  usePageContents,
} from "@/components/page-contents"
import { Signature } from "@/components/signature"
import { TerminalSection, revealStyle, slug } from "@/components/terminal"
import { WorkExperience } from "@/components/work-experience"
import { Flag } from "@/components/flags/flag"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  education,
  experience,
  languages,
  resume,
  skills,
} from "@/content/resume"
import { site } from "@/content/site"
import type { TableOfContentsItem } from "@/hooks/use-table-of-contents"
import { companyPeriod, groupByCompany } from "@/lib/experience"
import { shareMeta } from "@/lib/og"
import { resumeJsonLd } from "@/lib/structured-data"

// The most recent roles start expanded; older ones open on demand
const OPEN_ROLES = 2

// The page's sections and what's in them, linked by the ids they render with
const sections: Array<TableOfContentsItem> = [
  { id: "experience", title: "Experience", depth: 2 },
  ...groupByCompany(experience).map((company) => ({
    id: slug(company.name),
    title: company.name,
    depth: 3,
    meta: companyPeriod(company),
  })),
  { id: "skills", title: "Skills", depth: 2 },
  ...skills.map(({ name }) => ({
    id: `skills-${slug(name)}`,
    title: name,
    depth: 3,
  })),
  { id: "languages", title: "Languages", depth: 2 },
  { id: "education", title: "Education", depth: 2 },
]

const regions = new Intl.DisplayNames("en", { type: "region" })

export const Route = createFileRoute("/resume")({
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Resume",
        description: "Senior Software Engineer / Manager in London, UK.",
        meta: "ryck.dev/resume",
        path: "/resume",
      }),
      { title: `Resume - ${site.brand}` },
      {
        name: "description",
        content: `${site.name}, ${resume.title} in ${resume.location}: experience and skills.`,
      },
      resumeJsonLd(),
    ],
  }),
  component: Resume,
})

function Resume() {
  const contents = usePageContents(sections)

  return (
    // Microformats (h-resume, h-card, h-event) keep the resume machine-readable, as on ryck.dev
    <main className="h-resume mx-auto flex max-w-page flex-col px-6 pb-24 print:px-0 print:pb-0">
      <section
        className={cn(
          "flex flex-col gap-5 border-b pt-18 pb-10 print:pt-0 print:pb-6",
          // The contents bar, where it shows, is the divider instead
          contents.toc.length > 0 && "max-toc:border-b-0"
        )}
      >
        {/* The resume's contact; the summary below belongs to the resume, not the card */}
        <div className="p-contact h-card flex flex-col gap-5">
          <data className="u-url" value={site.url} hidden />
          <data className="u-photo" value={`${site.url}/avatar.jpg`} hidden />
          <div className="flex flex-col gap-1">
            <h1 className="p-name text-4xl font-semibold tracking-tight">
              {site.name}
            </h1>
            <p className="p-job-title text-muted-foreground">{resume.title}</p>
          </div>
          <ContactCard />
        </div>
        <div className="p-summary flex flex-col gap-3 text-base text-muted-foreground">
          {resume.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <PageContentsBar {...contents} />
      <PageContentsBody {...contents}>
        <TerminalSection
          label="Experience"
          command="ls -lt ~/experience"
          className="pt-10 print:pt-6"
        >
          <WorkExperience roles={experience} openRoles={OPEN_ROLES} />
        </TerminalSection>

        <TerminalSection
          label="Skills"
          command="ls ~/skills"
          className="pt-14 print:pt-8"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            {skills.map(({ name, items, wide }, index) => (
              <div
                key={name}
                data-reveal
                style={revealStyle(index)}
                className={cn(
                  "flex flex-col gap-2 print:break-inside-avoid",
                  wide && "sm:col-span-2"
                )}
              >
                <h3
                  id={`skills-${slug(name)}`}
                  className="text-sm font-semibold"
                >
                  {name}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((item) => (
                    <Badge key={item} variant="secondary" className="p-skill">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TerminalSection>

        <TerminalSection
          label="Languages"
          command="locale -a"
          className="pt-14 print:pt-8"
        >
          <ul className="grid gap-4 sm:grid-cols-3">
            {languages.map((language, index) => (
              <li
                key={language.code}
                data-reveal
                style={revealStyle(index)}
                className="flex flex-col gap-0.5"
              >
                <h3 className="text-base font-semibold">
                  {language.name}
                  {language.native && (
                    <span
                      lang={language.code}
                      className="ms-1.5 text-sm font-normal text-muted-foreground"
                    >
                      {language.native}
                    </span>
                  )}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {language.level}
                </p>
              </li>
            ))}
          </ul>
        </TerminalSection>

        <TerminalSection
          label="Education"
          command="cat ~/education"
          className="pt-14 print:pt-8"
        >
          <ol className="flex flex-col gap-6">
            {education.map((qualification, index) => (
              <li
                key={qualification.title}
                data-reveal
                style={revealStyle(index)}
                // Microformats, like the roles: each one an h-event
                className="p-education h-event flex flex-col gap-1 print:break-inside-avoid"
              >
                <h3 className="p-name text-base font-semibold">
                  {qualification.english}
                </h3>
                <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
                  <span className="p-location">{qualification.school}</span>
                  <Flag
                    code={qualification.country}
                    width={16}
                    alt={`In ${regions.of(qualification.country.toUpperCase())}`}
                    className="rounded-xs"
                  />
                  <span aria-hidden="true">·</span>
                  <span>
                    <time className="dt-start" dateTime={qualification.start}>
                      {qualification.start}
                    </time>
                    –
                    <time className="dt-end" dateTime={qualification.end}>
                      {qualification.end}
                    </time>
                  </span>
                </p>
                <p lang="es" className="text-sm text-muted-foreground italic">
                  {qualification.title}
                </p>
                <p className="p-summary text-sm text-muted-foreground">
                  {qualification.equivalent}
                </p>
              </li>
            ))}
          </ol>
        </TerminalSection>

        <footer className="flex flex-col items-end gap-2 pt-14 print:break-inside-avoid print:pt-6">
          {/* Paper never scrolls it into view, so print shows it whole */}
          <Signature
            replay
            className="w-28 print:[&_path]:opacity-100! print:[&_path]:[stroke-dasharray:none]!"
          />
          <p className="border-t pt-2 text-sm font-medium">{site.name}</p>
        </footer>
      </PageContentsBody>
    </main>
  )
}

/** How to reach Rick: email, where and when he is, and his CV and vCard. */
function ContactCard() {
  return (
    <Card>
      {/* On phones the QR code sits beside the details, above the buttons */}
      <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-5 sm:gap-x-6">
        <ul className="flex flex-col gap-2 self-start text-sm sm:self-end">
          <li className="flex items-center gap-2.5">
            <MailIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <a
              href={`mailto:${resume.email}`}
              className="u-email truncate font-medium hover:text-primary"
            >
              {resume.email}
            </a>
            <CopyButton
              value={resume.email}
              label="Copy email address"
              className="print:hidden"
            />
          </li>
          <li className="flex items-center gap-2.5">
            <MapPinIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="p-locality">{resume.location}</span>
          </li>
          {/* A clock on paper would be stale. Fixed at one line: the rolling
              digits are 2px taller than text, which would nudge the card */}
          <li className="flex h-5 items-center gap-2.5 print:hidden">
            <ClockIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground"
            />
            <LocalTime />
          </li>
        </ul>
        {/* Paper can't follow links; the details above and the QR code stay */}
        <div className="col-start-1 row-start-2 flex flex-wrap gap-2 max-sm:col-end-3 sm:self-start print:hidden">
          <Button
            nativeButton={false}
            render={<a href={`mailto:${resume.email}`} />}
          >
            <SendIcon data-icon="inline-start" />
            Email<span className="max-sm:hidden"> me</span>
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={resume.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <FileTextIcon data-icon="inline-start" />
            <span className="max-sm:hidden">Download</span> CV
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<a href="/ryck.vcf" download="Ricardo Gonzalez.vcf" />}
          >
            <ContactRoundIcon data-icon="inline-start" />
            <span className="max-sm:hidden">Download</span> vCard
          </Button>
        </div>
        {/* Small on paper, to save room */}
        <QrFlip className="col-start-2 row-start-1 size-20 self-start sm:row-end-3 sm:size-32 sm:self-center print:size-20" />
      </CardContent>
    </Card>
  )
}
