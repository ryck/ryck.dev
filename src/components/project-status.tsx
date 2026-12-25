import { Badge } from "@/components/ui/badge"
import type { Project } from "@/content/projects"

/** "alpha", beside a project's name, while it's still in development. */
export function ProjectStatus({ status }: Pick<Project, "status">) {
  if (!status) return null
  return (
    // Darker red in light mode, for contrast at this size
    <Badge
      variant="destructive"
      className="text-red-700 uppercase dark:text-destructive"
    >
      {status}
    </Badge>
  )
}
