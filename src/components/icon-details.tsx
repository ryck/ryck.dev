import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import { useEffect, useState } from "react"
import type { CSSProperties, ReactNode } from "react"
import { CopyStateIcon } from "@/components/copy-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { customizeSvg, toJsx } from "@/lib/icons"
import type { Customization, Icon } from "@/lib/icons"

const pullRequest = (pr: number) =>
  `https://github.com/lucide-icons/lucide/pull/${pr}`

/** Where the icon stands: in Lucide, in review, or only here. */
function status(icon: Icon): ReactNode {
  const { lucide } = icon
  if (icon.set === "animated") {
    return "Animated with CSS and SVG, based on a Lucide icon"
  }
  if (!lucide) return "Only here, not in Lucide"
  const link = (
    <a href={pullRequest(lucide.pr)} target="_blank" rel="noopener noreferrer">
      pull request #{lucide.pr}
      <ExternalLinkIcon aria-hidden="true" className="ms-0.5 inline size-3" />
    </a>
  )
  return lucide.state === "released" ? (
    <>
      In Lucide{lucide.lab && " Lab"}, from {link}
    </>
  ) : (
    <>In review for Lucide, in {link}</>
  )
}

const sizes = [16, 24, 32, 48] as const

/**
 * One icon, opened from the grid: big on Lucide's 24×24 grid, with its
 * details and ways to take it, customized as the page is.
 */
export function IconDetails({
  icon,
  customization,
  onClose,
}: {
  icon: Icon | undefined
  customization: Customization
  onClose: () => void
}) {
  // Kept while the dialog animates closed, so it doesn't empty first: the
  // last icon opened, updated as it renders rather than in an effect
  const [shown, setShown] = useState(icon)
  if (icon && icon !== shown) setShown(icon)

  return (
    <Dialog open={Boolean(icon)} onOpenChange={(open) => open || onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {shown && <Details icon={shown} customization={customization} />}
      </DialogContent>
    </Dialog>
  )
}

function Details({
  icon,
  customization,
}: {
  icon: Icon
  customization: Customization
}) {
  const svg = customizeSvg(icon, customization)
  const style = previewStyle(icon, customization)

  return (
    <div className="grid sm:grid-cols-[16rem_1fr]">
      <div className="flex items-center justify-center bg-muted/50 p-8 max-sm:border-b sm:border-e">
        {/* Lucide's grid: 24 squares across, 8px each at this size */}
        <span
          aria-hidden="true"
          className="icon-preview icon-grid size-48"
          data-set={icon.set}
          style={{ ...style, "--icon-size": "100%" } as CSSProperties}
          // Our own SVG files from src/content/icons, inlined so currentColor
          // and the CSS animations work
          // oxlint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: icon.svg }}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-5 p-5 text-sm">
        <div className="flex flex-col gap-1.5 pe-8">
          <DialogTitle className="font-mono text-base break-all">
            {icon.name}
          </DialogTitle>
          <DialogDescription className="text-sm/relaxed">
            {status(icon)}
          </DialogDescription>
        </div>

        <div className="flex flex-wrap items-end gap-5">
          {sizes.map((size) => (
            <figure key={size} className="flex flex-col items-center gap-1.5">
              <span
                aria-hidden="true"
                className="icon-preview flex"
                data-set={icon.set}
                style={
                  { ...style, "--icon-size": `${size}px` } as CSSProperties
                }
                // oxlint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: icon.svg }}
              />
              <figcaption className="font-mono text-xs text-muted-foreground">
                {size}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <CopyButton label="SVG" name={icon.name} value={svg} />
          <CopyButton
            label="JSX"
            name={icon.name}
            value={toJsx(icon.name, svg)}
          />
          <Button
            variant="outline"
            size="sm"
            // A download link, so not a native button
            nativeButton={false}
            render={
              <a
                href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
                download={`${icon.name}.svg`}
              />
            }
          >
            <DownloadIcon data-icon="inline-start" />
            Download
          </Button>
        </div>

        {icon.purposes.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium text-muted-foreground">
              Use it for
            </h3>
            <ul className="list-disc ps-4 text-sm/relaxed marker:text-muted-foreground">
              {icon.purposes.map((purpose) => (
                <li key={purpose}>{purpose}</li>
              ))}
            </ul>
          </section>
        )}

        {(icon.tags.length > 0 || icon.categories.length > 0) && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium text-muted-foreground">
              Found by
            </h3>
            <ul className="flex flex-wrap gap-1">
              {icon.categories.map((category) => (
                <li key={`category-${category}`}>
                  <Badge>{category}</Badge>
                </li>
              ))}
              {/* Tags that only repeat a category are left out */}
              {icon.tags
                .filter((tag) => !icon.categories.includes(tag))
                .map((tag) => (
                  <li key={tag}>
                    <Badge variant="outline">{tag}</Badge>
                  </li>
                ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

/** The page's colour and stroke width, for a preview of an icon. */
export function previewStyle(
  icon: Icon,
  { color, strokeWidth }: Customization
) {
  return {
    "--icon-stroke": strokeWidth,
    ...(color && icon.set === "lucide" && { color }),
  } as CSSProperties
}

function CopyButton({
  label,
  name,
  value,
}: {
  label: string
  name: string
  value: string
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timeout)
  }, [copied])

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={`Copy ${name} as ${label}`}
        data-copied={copied || undefined}
        // The same tick as the site's other copy buttons, bigger and green
        className="group/copy"
        onClick={() => {
          navigator.clipboard
            .writeText(value)
            .then(() => setCopied(true))
            .catch(() => {})
        }}
      >
        <span
          data-icon="inline-start"
          className="grid size-3 place-items-center *:col-start-1 *:row-start-1 group-data-copied/copy:scale-125 *:last:text-green-600 motion-safe:transition-[scale] motion-safe:duration-200 dark:*:last:text-green-500"
        >
          <CopyStateIcon />
        </span>
        {label}
      </Button>
      {/* Outside the button, whose contents aren't announced reliably */}
      <output className="sr-only">
        {copied ? `Copied ${name} as ${label}` : ""}
      </output>
    </>
  )
}
