import { CircleXIcon } from "lucide-react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

/** Where a page or section's numbers would be, when their source is down. */
export function Unavailable({
  source,
  className,
}: {
  /** Whose numbers they are, like "Spotify" */
  source: string
  className?: string
}) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia>
          <CircleXIcon
            aria-hidden="true"
            className="size-12 text-destructive"
          />
        </EmptyMedia>
        <EmptyTitle className="text-lg">
          {source} numbers are unavailable
        </EmptyTitle>
        <EmptyDescription>
          {source} isn't answering right now. Try again later.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
