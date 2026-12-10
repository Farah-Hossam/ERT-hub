export type ProjectStatus = "planned" | "active" | "on_hold" | "completed" | "archived";
export type MilestoneStatus = "pending" | "done";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  team_id: string | null;
  owner_id: string | null;
  start_date: string | null;
  end_date: string | null;
  created_by: string;
  created_at: string;
  owner: { id: string; full_name: string } | null;
  team: { id: string; name: string; color: string } | null;
}

// Worked out by the database from ALL of a project's tasks
export interface ProjectStats {
  task_count: number;
  completed_count: number;
  overdue_count: number;
  avg_progress: number | null; // null when the project has no tasks yet
}

export interface ProjectWithStats extends Project {
  stats: ProjectStats;
}

export interface Milestone {
  id: string;
  project_id: string;
  name: string;
  target_date: string;
  status: MilestoneStatus;
}

export interface ProjectFormData {
  name: string;
  description: string;
  status: ProjectStatus;
  team_id: string;
  owner_id: string;
  start_date: string;
  end_date: string;
}

export interface MilestoneFormData {
  name: string;
  target_date: string;
}
