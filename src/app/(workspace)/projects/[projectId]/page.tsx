"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Pencil, User } from "lucide-react";
import { TeamBadge } from "@/components/shared/TeamBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { projectStatuses } from "@/config/project-status";
import { MilestoneList } from "@/features/projects/components/MilestoneList";
import { ProjectForm } from "@/features/projects/components/ProjectForm";
import { useProject } from "@/features/projects/hooks/useProjects";
import { TaskCard } from "@/features/tasks/components/TaskCard";
import { useTaskMembers } from "@/features/tasks/hooks/useTaskMembers";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { formatDueDate } from "@/features/tasks/utils";
import { useTeams } from "@/features/team/hooks/useTeams";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { isAdminOrOperations, manageableTeams } from "@/lib/access";
import { cn } from "@/lib/utils";

type Tab = "overview" | "tasks" | "milestones";
const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "tasks", label: "Tasks" },
  { value: "milestones", label: "Milestones" },
];

function Stat({ label, value, alert }: { label: string; value: string | number; alert?: boolean }) {
  return (
    <div className="rounded-lg bg-surface-secondary/60 px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("text-xl font-bold", alert && Number(value) > 0 && "text-red-600 dark:text-red-400")}>{value}</p>
    </div>
  );
}

export default function ProjectPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = String(params.projectId);
  const router = useRouter();
  const { project, milestones, loading, error, editProject, removeProject, addMilestone, changeMilestone, removeMilestone } =
    useProject(projectId);
  const { tasks } = useTasks();
  const { profile, memberships } = useCurrentUser();
  const { teams } = useTeams();
  const [tab, setTab] = useState<Tab>("overview");
  const [editOpen, setEditOpen] = useState(false);

  const creatableTeams = useMemo(() => manageableTeams(profile, memberships, teams), [profile, memberships, teams]);
  const canManage =
    !!profile &&
    !!project &&
    (isAdminOrOperations(profile) ||
      project.created_by === profile.id ||
      (project.team_id !== null && creatableTeams.some((t) => t.id === project.team_id)));
  const members = useTaskMembers(canManage);
  const projectTasks = tasks.filter((t) => t.project_id === projectId);

  if (loading) return <p className="text-sm text-muted">Loading...</p>;

  const back = (
    <Link href="/projects" className="inline-flex w-fit items-center gap-1 text-sm text-muted hover:text-foreground">
      <ArrowLeft size={14} /> Projects
    </Link>
  );

  if (error || !project) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <Card>
          <p className="text-sm text-muted">
            {error ? `Could not load this project: ${error}` : "This project doesn't exist, or you don't have access to it."}
          </p>
        </Card>
      </div>
    );
  }

  const { stats } = project;
  const status = projectStatuses[project.status];
  const reached = milestones.filter((m) => m.status === "done").length;

  return (
    <div className="flex flex-col gap-6">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={status.variant}>{status.label}</Badge>
            {project.team && <TeamBadge team={project.team} />}
          </div>
        </div>
        {canManage && (
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil size={14} />
            Edit
          </Button>
        )}
      </div>

      <div role="tablist" aria-label="Project sections" className="flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <button key={t.value} type="button" role="tab" aria-selected={tab === t.value} onClick={() => setTab(t.value)}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors",
              tab === t.value ? "border-brand text-brand" : "border-transparent text-muted hover:text-foreground")}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <div>
              <div className="mb-1 flex items-baseline justify-between">
                <p className="text-sm font-medium">Overall progress</p>
                <p className="text-2xl font-bold">{stats.avg_progress === null ? "-" : `${stats.avg_progress}%`}</p>
              </div>
              {stats.avg_progress === null ? (
                <p className="text-sm text-muted">No tasks yet. Choose this project when you create a task.</p>
              ) : (
                <ProgressBar value={stats.avg_progress} showPercentage={false}
                  variant={project.status === "completed" ? "success" : stats.overdue_count > 0 ? "danger" : "brand"} />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Tasks" value={stats.task_count} />
              <Stat label="Completed" value={stats.completed_count} />
              <Stat label="Overdue" value={stats.overdue_count} alert />
              <Stat label="Milestones reached" value={`${reached}/${milestones.length}`} />
            </div>
            <p className="text-xs text-muted">Progress is the average progress of all the project&apos;s tasks.</p>
          </Card>
          <Card className="flex flex-col gap-3">
            {project.description && <p className="whitespace-pre-wrap text-sm">{project.description}</p>}
            <div className="flex flex-col gap-2 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <User size={16} className="shrink-0" />
                Owner: {project.owner?.full_name || "None"}
              </span>
              <span className="inline-flex items-center gap-2">
                <CalendarDays size={16} className="shrink-0" />
                {project.start_date ? formatDueDate(project.start_date) : "No start date"} to{" "}
                {project.end_date ? formatDueDate(project.end_date) : "no end date"}
              </span>
            </div>
          </Card>
        </div>
      )}

      {tab === "tasks" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            {projectTasks.length === 0 ? "No tasks in this project that you can see." : (
              <>
                {projectTasks.length} tasks you can see. To update one, open it on the{" "}
                <Link href="/tasks" className="font-medium text-brand hover:underline">Tasks page</Link>.
              </>
            )}
            {stats.task_count > projectTasks.length && ` The project has ${stats.task_count} in total.`}
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projectTasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        </div>
      )}

      {tab === "milestones" && (
        <MilestoneList milestones={milestones} canManage={canManage} onAdd={addMilestone}
          onChangeStatus={changeMilestone} onDelete={removeMilestone} />
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit project" closeOnBackdrop={false}>
        {editOpen && (
          <ProjectForm
            project={project}
            teams={creatableTeams}
            teamRequired={!isAdminOrOperations(profile)}
            members={members}
            onCancel={() => setEditOpen(false)}
            onSubmit={async (data) => {
              await editProject(data);
              setEditOpen(false);
            }}
            onDelete={
              profile && (isAdminOrOperations(profile) || project.created_by === profile.id)
                ? async () => {
                    await removeProject();
                    router.replace("/projects");
                  }
                : undefined
            }
          />
        )}
      </Modal>
    </div>
  );
}
