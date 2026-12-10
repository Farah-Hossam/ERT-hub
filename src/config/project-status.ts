import type { BadgeVariant } from "@/config/task-status";
import type { ProjectStatus } from "@/features/projects/types/project.types";

export const projectStatuses: Record<ProjectStatus, { label: string; variant: BadgeVariant }> = {
  planned: { label: "Planned", variant: "neutral" },
  active: { label: "Active", variant: "info" },
  on_hold: { label: "On hold", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  archived: { label: "Archived", variant: "neutral" },
};
