"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { ProjectForm } from "@/features/projects/components/ProjectForm";
import { useProjects } from "@/features/projects/hooks/useProjects";
import type { ProjectStatus } from "@/features/projects/types/project.types";
import { useTaskMembers } from "@/features/tasks/hooks/useTaskMembers";
import { useTeams } from "@/features/team/hooks/useTeams";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { canCreateTasks, isAdminOrOperations, manageableTeams } from "@/lib/access";

const GROUPS: { title: string; statuses: ProjectStatus[] }[] = [
  { title: "Active", statuses: ["active", "on_hold"] },
  { title: "Planned", statuses: ["planned"] },
  { title: "Completed", statuses: ["completed"] },
  { title: "Archived", statuses: ["archived"] },
];

export default function ProjectsPage() {
  const { projects, loading, error, addProject } = useProjects();
  const { profile, memberships } = useCurrentUser();
  const { teams } = useTeams();
  const [createOpen, setCreateOpen] = useState(false);

  // Same rule as tasks: whoever can create tasks for a team can create its projects
  const creatableTeams = useMemo(() => manageableTeams(profile, memberships, teams), [profile, memberships, teams]);
  const canCreate = canCreateTasks(profile, memberships, teams);
  const members = useTaskMembers(canCreate);

  const groups = GROUPS.map((g) => ({ ...g, items: projects.filter((p) => g.statuses.includes(p.status)) })).filter(
    (g) => g.items.length > 0
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-sm text-muted">{loading ? "Loading..." : `${projects.length} projects`}</p>
        </div>
        {canCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={16} />
            New project
          </Button>
        )}
      </div>

      {error && (
        <Card>
          <p className="text-sm text-red-600">Could not load projects: {error}</p>
        </Card>
      )}
      {!loading && !error && projects.length === 0 && (
        <Card>
          <p className="text-sm text-muted">
            No projects to show.{canCreate && " Create one to group related tasks and track their progress."}
          </p>
        </Card>
      )}

      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
            {group.title} ({group.items.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {group.items.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      ))}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New project" closeOnBackdrop={false}>
        <ProjectForm
          project={null}
          teams={creatableTeams}
          teamRequired={!isAdminOrOperations(profile)}
          members={members}
          onCancel={() => setCreateOpen(false)}
          onSubmit={async (data) => {
            await addProject(data);
            setCreateOpen(false);
          }}
        />
      </Modal>
    </div>
  );
}
