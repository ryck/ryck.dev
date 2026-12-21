import { Tabs } from "@base-ui/react/tabs"
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { RotateCcwIcon, SearchIcon, SlidersHorizontalIcon } from "lucide-react"
import { useId, useMemo, useState } from "react"
import type { CSSProperties } from "react"
import { IconDetails, previewStyle } from "@/components/icon-details"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"
import { site } from "@/content/site"
import {
  allIcons,
  animatedIcons,
  defaultCustomization,
  iconCategories,
  lucideIcons,
  searchIcons,
} from "@/lib/icons"
import type { Customization, Icon } from "@/lib/icons"
import { shareMeta } from "@/lib/og"

type IconsSearch = {
  q?: string
  /** Lucide icons unless it's "animated" */
  set?: "animated"
  category?: string
  /** The icon open in the details dialog */
  icon?: string
}

const description = `${allIcons.length} icons I've drawn: Lucide-style ones, some now in Lucide, and animated ones. Search them, set their colour, stroke and size, and copy them as SVG or JSX.`

export const Route = createFileRoute("/icons")({
  validateSearch: (search: Record<string, unknown>): IconsSearch => ({
    q: typeof search.q === "string" && search.q ? search.q : undefined,
    set: search.set === "animated" ? "animated" : undefined,
    category:
      typeof search.category === "string" && search.category
        ? search.category
        : undefined,
    icon:
      typeof search.icon === "string" &&
      allIcons.some(({ name }) => name === search.icon)
        ? search.icon
        : undefined,
  }),
  head: () => ({
    meta: [
      ...shareMeta({
        title: "Icons",
        description,
        meta: "ryck.dev/icons",
        path: "/icons",
      }),
      { title: `Icons - ${site.brand}` },
      { name: "description", content: description },
    ],
  }),
  component: Icons,
})

const sets = {
  lucide: { label: "Lucide", icons: lucideIcons },
  animated: { label: "Animated", icons: animatedIcons },
} as const

// Only Lucide icons have categories, from Lucide's metadata
const categories = iconCategories(lucideIcons)
const inLucide = lucideIcons.filter(
  ({ lucide }) => lucide?.state === "released"
)
const inReview = lucideIcons.filter(({ lucide }) => lucide?.state === "review")

function Icons() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const [customization, setCustomization] = useState(defaultCustomization)
  const set = search.set ?? "lucide"

  const setSearch = (next: Partial<IconsSearch>) =>
    navigate({
      search: (prev) => ({ ...prev, ...next }),
      replace: true,
      resetScroll: false,
    })

  const results = useMemo(
    () =>
      searchIcons(sets[set].icons, search.q ?? "").filter(
        (icon) => !search.category || icon.categories.includes(search.category)
      ),
    [set, search.q, search.category]
  )
  // What the search finds on the other tab, to offer it when this one has none
  const other = set === "lucide" ? "animated" : "lucide"
  const otherCount = search.q
    ? searchIcons(sets[other].icons, search.q).length
    : 0
  const open = allIcons.find(({ name }) => name === search.icon)

  return (
    <main className="mx-auto flex max-w-page flex-col px-6 pb-24">
      <section className="flex flex-col gap-3 pt-18 pb-8">
        <h1 className="text-4xl font-semibold tracking-tight">Icons</h1>
        <p className="text-base text-muted-foreground">
          {allIcons.length} icons I&apos;ve drawn, free to use.{" "}
          {lucideIcons.length} follow{" "}
          <a
            href="https://lucide.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline underline-offset-4"
          >
            Lucide
          </a>
          &apos;s guidelines: {inLucide.length} are in Lucide now,{" "}
          {inReview.length} are in review and the rest are just mine. The other{" "}
          {animatedIcons.length} are animated. Pick one to copy it as SVG or
          JSX.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
        <Sidebar
          customization={customization}
          onCustomize={setCustomization}
          category={search.category}
          set={set}
        />

        <Tabs.Root
          value={set}
          onValueChange={(value) =>
            setSearch({
              set: value === "animated" ? "animated" : undefined,
              // Categories are Lucide's, so they don't carry over
              category: undefined,
            })
          }
          className="flex min-w-0 flex-col gap-4"
        >
          <Tabs.List
            aria-label="Icon sets"
            className="relative flex gap-6 border-b"
          >
            {(["lucide", "animated"] as const).map((value) => (
              <Tabs.Tab
                key={value}
                value={value}
                className="-mb-px flex items-center gap-2 pb-2.5 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:underline data-active:text-foreground"
              >
                {sets[value].label}
                {/* While searching, how many each set has that match */}
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {search.q
                    ? searchIcons(sets[value].icons, search.q).length
                    : sets[value].icons.length}
                </span>
              </Tabs.Tab>
            ))}
            {/* The accent line under the current tab, as in the site's nav */}
            <Tabs.Indicator className="absolute -bottom-px left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-[1px] bg-primary motion-safe:transition-[translate,width] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0,0,1)]" />
          </Tabs.List>

          <InputGroup className="h-9">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label={`Search ${sets[set].label} icons`}
              placeholder={`Search ${sets[set].icons.length} ${sets[set].label.toLowerCase()} icons…`}
              value={search.q ?? ""}
              onChange={(event) =>
                setSearch({ q: event.target.value || undefined })
              }
            />
          </InputGroup>

          {(["lucide", "animated"] as const).map((value) => (
            <Tabs.Panel
              key={value}
              value={value}
              className="flex flex-col gap-4 outline-none"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                {/* Announced as the results change */}
                <output>
                  {results.length} {results.length === 1 ? "icon" : "icons"}
                  {search.category && ` in ${search.category}`}
                </output>
                {value === "lucide" && (
                  <p className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5">
                      <StatusDot state="released" /> In Lucide
                    </span>
                    <span className="flex items-center gap-1.5">
                      <StatusDot state="review" /> In review
                    </span>
                  </p>
                )}
              </div>

              {results.length > 0 ? (
                <ul
                  className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2"
                  style={
                    {
                      "--icon-size": `${customization.size}px`,
                    } as CSSProperties
                  }
                >
                  {results.map((icon) => (
                    <li key={icon.name}>
                      <IconTile icon={icon} customization={customization} />
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty className="border py-12">
                  <EmptyHeader>
                    <EmptyTitle>No icons found</EmptyTitle>
                    <EmptyDescription>
                      {search.q
                        ? `Nothing here matches “${search.q}”${search.category ? ` in ${search.category}` : ""}.`
                        : `Nothing in ${search.category}.`}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent className="flex-row flex-wrap justify-center">
                    {otherCount > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setSearch({
                            set: other === "animated" ? "animated" : undefined,
                            category: undefined,
                          })
                        }
                      >
                        {otherCount} in {sets[other].label}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setSearch({ q: undefined, category: undefined })
                      }
                    >
                      Show all {sets[value].label.toLowerCase()} icons
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
            </Tabs.Panel>
          ))}
        </Tabs.Root>
      </div>

      <IconDetails
        icon={open}
        customization={customization}
        onClose={() => setSearch({ icon: undefined })}
      />
    </main>
  )
}

/** A filled dot for icons in Lucide, a ring for those in review. */
function StatusDot({ state }: { state: "released" | "review" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-2 rounded-full",
        state === "released"
          ? "bg-primary"
          : "ring-[1.5px] ring-primary ring-inset"
      )}
    />
  )
}

function IconTile({
  icon,
  customization,
}: {
  icon: Icon
  customization: Customization
}) {
  return (
    <Link
      to="/icons"
      search={(prev) => ({ ...prev, icon: icon.name })}
      replace
      resetScroll={false}
      className="group relative flex aspect-square flex-col items-center gap-2 rounded-lg border bg-card p-2 pt-3 transition-colors hover:border-foreground/20 hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden="true"
        className="icon-preview flex flex-1 items-center"
        data-set={icon.set}
        style={previewStyle(icon, customization)}
        // Our own SVG files from src/content/icons, inlined so currentColor,
        // the stroke width and the CSS animations work
        // oxlint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: icon.svg }}
      />
      {/* Up to two lines, wrapping after a hyphen; longer names end in an
          ellipsis, and the details show them whole */}
      <span className="line-clamp-2 w-full text-center font-mono text-[0.6875rem] leading-snug text-muted-foreground group-hover:text-foreground">
        {icon.name}
      </span>
      {icon.lucide && (
        <span className="absolute end-2 top-2 flex">
          <StatusDot state={icon.lucide.state} />
          <span className="sr-only">
            {icon.lucide.state === "released" ? ", in Lucide" : ", in review"}
          </span>
        </span>
      )}
    </Link>
  )
}

const strokeWidths = { min: 0.5, max: 3, step: 0.25 }
const iconSizes = { min: 16, max: 48, step: 4 }

/**
 * The customizer and the categories: beside the grid on large screens, folded
 * under a button above it on smaller ones.
 */
function Sidebar({
  customization,
  onCustomize,
  category,
  set,
}: {
  customization: Customization
  onCustomize: (customization: Customization) => void
  category?: string
  set: Icon["set"]
}) {
  // Animated icons keep their own colours and strokes, so only the size
  // applies to them; and only Lucide icons have categories
  const lucide = set === "lucide"
  const { color, strokeWidth, size } = customization
  const [open, setOpen] = useState(false)
  const panel = useId()
  const customized =
    color !== undefined ||
    strokeWidth !== defaultCustomization.strokeWidth ||
    size !== defaultCustomization.size

  return (
    <div className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
      <Button
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
        className="self-start lg:hidden"
      >
        <SlidersHorizontalIcon data-icon="inline-start" />
        Customise
      </Button>
      {/* Always shown on large screens, where there's room beside the grid */}
      <div
        id={panel}
        className={cn("flex flex-col gap-6", !open && "max-lg:hidden")}
      >
        <section aria-labelledby="customise" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 id="customise" className="text-sm font-medium">
              Customise
            </h2>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Reset colour, stroke and size"
              disabled={!customized}
              onClick={() => onCustomize(defaultCustomization)}
            >
              <RotateCcwIcon />
            </Button>
          </div>

          {lucide && (
            <>
              <div className="flex items-center justify-between gap-3 text-sm">
                <label htmlFor="icon-color" className="text-muted-foreground">
                  Colour
                </label>
                <span className="flex items-center gap-1.5">
                  {/* Until one's picked, icons take the text colour */}
                  <span className="font-mono text-xs text-muted-foreground">
                    {color ?? "currentColor"}
                  </span>
                  <input
                    id="icon-color"
                    type="color"
                    // The picker needs a colour to start from: the accent
                    value={color ?? "#d08700"}
                    onChange={(event) =>
                      onCustomize({
                        ...customization,
                        color: event.target.value,
                      })
                    }
                    className="size-7 cursor-pointer rounded-md border bg-transparent p-0.5"
                  />
                </span>
              </div>

              <Setting
                label="Stroke width"
                value={strokeWidth}
                unit="px"
                range={strokeWidths}
                onChange={(value) =>
                  onCustomize({ ...customization, strokeWidth: value })
                }
              />
            </>
          )}
          <Setting
            label="Size"
            value={size}
            unit="px"
            range={iconSizes}
            onChange={(value) => onCustomize({ ...customization, size: value })}
          />
          <p className="text-xs text-muted-foreground">
            {lucide
              ? "Copies and downloads come out as set here."
              : "Animated icons keep their own colours and strokes; copies and downloads come out at this size."}
          </p>
        </section>

        {lucide && (
          <nav aria-labelledby="categories" className="flex flex-col gap-2">
            <h2 id="categories" className="text-sm font-medium">
              Categories
            </h2>
            <ul className="flex flex-wrap gap-1 lg:flex-col lg:gap-0.5">
              <li>
                <CategoryLink
                  name={undefined}
                  label="All"
                  count={lucideIcons.length}
                  current={!category}
                />
              </li>
              {categories.map(({ name, count }) => (
                <li key={name}>
                  <CategoryLink
                    name={name}
                    label={name}
                    count={count}
                    current={category === name}
                  />
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </div>
  )
}

function CategoryLink({
  name,
  label,
  count,
  current,
}: {
  name: string | undefined
  label: string
  count: number
  current: boolean
}) {
  return (
    <Link
      to="/icons"
      search={(prev) => ({ ...prev, category: name })}
      replace
      resetScroll={false}
      aria-current={current ? "true" : undefined}
      className={cn(
        "flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm text-muted-foreground capitalize transition-colors hover:bg-muted hover:text-foreground max-lg:border",
        current && "bg-muted font-medium text-foreground"
      )}
    >
      {label.replace("-", " & ")}
      <span className="font-mono text-xs tabular-nums">{count}</span>
    </Link>
  )
}

function Setting({
  label,
  value,
  unit,
  range,
  onChange,
}: {
  label: string
  value: number
  unit: string
  range: { min: number; max: number; step: number }
  onChange: (value: number) => void
}) {
  return (
    <div className="flex flex-col gap-2.5 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-xs tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <Slider
        getAriaLabel={() => label}
        value={[value]}
        {...range}
        onValueChange={(next) => {
          const [first] = Array.isArray(next) ? next : [next]
          onChange(first)
        }}
      />
    </div>
  )
}
