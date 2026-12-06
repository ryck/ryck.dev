import { useMemo } from "react"
import type { ReactNode } from "react"
import { cn } from "cn"
import {
  TableOfContents,
  TableOfContentsHeader,
  TableOfContentsList,
  TableOfContentsMobile,
  useScrollSpy,
} from "@/components/table-of-contents"
import type { TableOfContentsItem } from "@/hooks/use-table-of-contents"

// Pages with at least this many h2s and h3s get a table of contents
const TOC_MIN_HEADINGS = 5

/**
 * A long page's table of contents, empty for a short one, and the heading
 * scrolled to.
 */
export function usePageContents(headings: Array<TableOfContentsItem>) {
  const toc = useMemo(
    () => (headings.length >= TOC_MIN_HEADINGS ? headings : []),
    [headings]
  )
  const activeId = useScrollSpy(
    useMemo(() => toc.map((heading) => heading.id), [toc]),
    // Headings count as reached once under the site header and the phone bar
    { rootMargin: "-140px 0px 0px 0px" }
  )
  return { toc, activeId }
}

type PageContentsProps = ReturnType<typeof usePageContents>

/** The contents bar that sticks under the header, below wide screens. */
export function PageContentsBar({ toc, activeId }: PageContentsProps) {
  if (toc.length === 0) return null
  // Wide screens have room for it beside the page instead
  return (
    <TableOfContentsMobile
      items={toc}
      activeId={activeId}
      className="-mx-6 2xl:hidden print:hidden"
    />
  )
}

/**
 * The contents in the margin on wide screens, following the page down. It
 * fills the nearest positioned parent, from `className`'s top if given.
 */
export function PageContentsAside({
  toc,
  activeId,
  className,
}: PageContentsProps & { className?: string }) {
  if (toc.length === 0) return null
  return (
    <aside
      className={cn(
        "absolute start-full top-0 bottom-0 ms-10 hidden w-52 2xl:block print:hidden",
        className
      )}
    >
      <TableOfContents
        items={toc}
        activeId={activeId}
        className="sticky top-[calc(var(--header-height)+2rem)]"
      >
        <TableOfContentsHeader lang="en" className="mt-2" />
        <TableOfContentsList />
      </TableOfContents>
    </aside>
  )
}

/**
 * The page's body, with its contents in the margin beside it on wide screens,
 * unless `aside` is false because the page puts them somewhere else.
 */
export function PageContentsBody({
  toc,
  activeId,
  aside = true,
  className,
  children,
}: PageContentsProps & {
  aside?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className="relative">
      <div
        className={cn(
          // Jumps land below the phone bar too, while it's showing
          toc.length > 0 && "max-2xl:[&_[id]]:scroll-mt-12",
          className
        )}
      >
        {children}
      </div>
      {aside && <PageContentsAside toc={toc} activeId={activeId} />}
    </div>
  )
}
