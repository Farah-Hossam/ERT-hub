"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { projectStatuses } from "@/config/project-status";
import type { TaskMember } from "@/features/tasks/types/task.types";
import type { Team } from "@/features/team/types/team.types";
import type { Project, ProjectFormData, ProjectStatus } from "../types/project.types";

const statusOptions = Object.entries(projectStatuses).map(([value, { label }]) => ({ value, label }));
type Errors = Partial<Record<"name" | "team_id" | "end_date", string>>;

interface ProjectFormProps {
  project: Project | null; // the project being edited, or null for a new one
  teams: Team[]; // teams this person can create projects for
  teamRequired: boolean;
  members: TaskMember[];
  onSubmit: (data: ProjectFormData) => Promise<void>;
  onDelete?: () => Promise<void>;
  onCancel: () => void;
}

export function ProjectForm({ project, teams, teamRequired, members, onSubmit, onDelete, onCancel }: ProjectFormProps) {
  const [form, setForm] = useState<ProjectFormData>({
    name: project?.name ?? "",
    description: project?.description ?? "",
    status: project?.status ?? "active",
    team_id: project?.team_id ?? "",
    owner_id: project?.owner_id ?? "",
    start_date: project?.start_date ?? "",
    end_date: project?.end_date ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function update<K extends keyof ProjectFormData>(key: K, value: ProjectFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function run(kind: "save" | "delete", action: () => Promise<void>) {
    setError(null);
    setBusy(kind);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(null);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found: Errors = {};
    if (!form.name.trim()) found.name = "Give the project a name";
    if (teamRequired && !form.team_id) found.team_id = "Choose a team for this project";
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      found.end_date = "The end date can't be before the start date";
    }
    setErrors(found);
    if (Object.keys(found).length === 0) run("save", () => onSubmit(form));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <Input label="Project name" placeholder="Chassis 2027" required value={form.name}
        onChange={(e) => update("name", e.target.value)} error={errors.name} />
      <Textarea label="Description" rows={3} placeholder="What is this project about?" value={form.description}
        onChange={(e) => update("description", e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Team" required={teamRequired} placeholder={teamRequired ? "Choose a team" : "No team"}
          options={teams.map((t) => ({ value: t.id, label: t.name }))} value={form.team_id}
          onChange={(e) => update("team_id", e.target.value)} error={errors.team_id} />
        <Select label="Status" options={statusOptions} value={form.status}
          onChange={(e) => update("status", e.target.value as ProjectStatus)} />
      </div>
      <Select label="Owner" placeholder={project ? "No owner" : "Me"}
        options={members.map((m) => ({ value: m.id, label: m.full_name || m.email || "Unnamed" }))}
        value={form.owner_id} onChange={(e) => update("owner_id", e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Start date" type="date" value={form.start_date} onChange={(e) => update("start_date", e.target.value)} />
        <Input label="End date" type="date" value={form.end_date} onChange={(e) => update("end_date", e.target.value)} error={errors.end_date} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center justify-between gap-2 pt-2">
        {onDelete ? (
          confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted">Delete? Its tasks stay.</span>
              <Button variant="destructive" size="sm" loading={busy === "delete"} onClick={() => run("delete", onDelete)}>Yes</Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>No</Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>Delete project</Button>
          )
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" loading={busy === "save"}>{project ? "Save project" : "Create project"}</Button>
        </div>
      </div>
    </form>
  );
}
