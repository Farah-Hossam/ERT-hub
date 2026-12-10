import { createClient } from "@/lib/supabase/client";
import type {
  Milestone,
  MilestoneFormData,
  MilestoneStatus,
  Project,
  ProjectFormData,
  ProjectStats,
  ProjectWithStats,
} from "../types/project.types";

const PROJECT_SELECT = "*, owner:profiles!owner_id(id, full_name), team:teams(id, name, color)";
type StatsRow = ProjectStats & { project_id: string };
const NO_STATS: ProjectStats = { task_count: 0, completed_count: 0, overdue_count: 0, avg_progress: null };

function withStats(projects: Project[], stats: StatsRow[]): ProjectWithStats[] {
  const byId = new Map(stats.map((s) => [s.project_id, s]));
  return projects.map((p) => ({ ...p, stats: byId.get(p.id) ?? NO_STATS }));
}

export async function getProjects(): Promise<ProjectWithStats[]> {
  const supabase = createClient();
  const [projects, stats] = await Promise.all([
    supabase.from("projects").select(PROJECT_SELECT).order("created_at", { ascending: false }),
    supabase.rpc("project_stats"),
  ]);
  if (projects.error) throw new Error(projects.error.message);
  if (stats.error) throw new Error(stats.error.message);
  return withStats((projects.data ?? []) as unknown as Project[], (stats.data ?? []) as StatsRow[]);
}

export async function getProject(id: string): Promise<ProjectWithStats | null> {
  const supabase = createClient();
  const [project, stats] = await Promise.all([
    supabase.from("projects").select(PROJECT_SELECT).eq("id", id).maybeSingle(),
    supabase.rpc("project_stats", { p_project: id }),
  ]);
  if (project.error) throw new Error(project.error.message);
  if (stats.error) throw new Error(stats.error.message);
  if (!project.data) return null;
  return withStats([project.data as unknown as Project], (stats.data ?? []) as StatsRow[])[0];
}

function toRow(input: ProjectFormData) {
  return {
    name: input.name.trim(),
    description: input.description.trim() || null,
    status: input.status,
    team_id: input.team_id || null,
    start_date: input.start_date || null,
    end_date: input.end_date || null,
  };
}

export async function createProject(input: ProjectFormData): Promise<void> {
  const supabase = createClient();
  // Without an owner, the database uses the person creating the project
  const row = input.owner_id ? { ...toRow(input), owner_id: input.owner_id } : toRow(input);
  const { error } = await supabase.from("projects").insert(row);
  if (error) throw new Error(error.message);
}

export async function updateProject(id: string, input: ProjectFormData): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("projects")
    .update({ ...toRow(input), owner_id: input.owner_id || null })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("You don't have permission to change this project");
}

export async function deleteProject(id: string): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase.from("projects").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error("Only the creator, operations or admins can delete a project");
  }
}

export async function getMilestones(projectId: string): Promise<Milestone[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("milestones")
    .select("id, project_id, name, target_date, status")
    .eq("project_id", projectId)
    .order("target_date", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Milestone[];
}

export async function createMilestone(projectId: string, input: MilestoneFormData): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("milestones")
    .insert({ project_id: projectId, name: input.name.trim(), target_date: input.target_date });
  if (error) throw new Error(error.message);
}

export async function setMilestoneStatus(id: string, status: MilestoneStatus): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase.from("milestones").update({ status }).eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("You don't have permission to change this milestone");
}

export async function deleteMilestone(id: string): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase.from("milestones").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("You don't have permission to delete this milestone");
}
