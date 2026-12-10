import Link from "next/link";
import { CalendarDays, User } from "lucide-react";
import { TeamBadge } from "@/components/shared/TeamBadge";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { projectStatuses } from "@/config/project-status";
import { formatDueDate } from "@/features/tasks/utils";
import type { ProjectWithStats } from "../types/project.types";

export function ProjectCard({ project }: { project: ProjectWithStats }) {
  const { stats } = project;
  const status = projectStatuses[project.status];

  return (
    <Link href={`/projects/${project.id}`} className="block">
      <Card
        interactive
        className="flex h-full flex-col gap-3"
        style={project.team ? { borderLeftColor: project.team.color, borderLeftWidth: 4 } : undefined}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-semibold leading-snug">{project.name}</h2>
          <Badge variant={status.variant}>{status.label}</Badge>
        </div>
        {project.team && (
          <div>
            <TeamBadge team={project.team} />
          </div>
        )}
        {project.description && <p className="line-clamp-2 text-sm text-muted">{project.description}</p>}
        <div className="mt-auto flex flex-col gap-1.5">
          {stats.avg_progress === null ? (
            <p className="text-xs text-muted">No tasks yet</p>
          ) : (
            <ProgressBar
              value={stats.avg_progress}
              label={`${stats.completed_count} of ${stats.task_count} tasks done`}
              variant={project.status === "completed" ? "success" : stats.overdue_count > 0 ? "danger" : "brand"}
            />
          )}
          {stats.overdue_count > 0 && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{stats.overdue_count} overdue</p>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-muted">
          <span className="inline-flex min-w-0 items-center gap-1">
            <User size={14} className="shrink-0" />
            <span className="truncate">{project.owner?.full_name || "No owner"}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <CalendarDays size={14} />
            {project.end_date ? formatDueDate(project.end_date) : "No end date"}
          </span>
        </div>
      </Card>
    </Link>
  );
}
