"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createMilestone,
  createProject,
  deleteMilestone,
  deleteProject,
  getMilestones,
  getProject,
  getProjects,
  setMilestoneStatus,
  updateProject,
} from "../services/projectService";
import type {
  Milestone,
  MilestoneFormData,
  MilestoneStatus,
  ProjectFormData,
  ProjectWithStats,
} from "../types/project.types";

// All the projects you can see
export function useProjects() {
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setProjects(await getProjects());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addProject = useCallback(
    async (input: ProjectFormData) => {
      await createProject(input);
      await refresh();
    },
    [refresh]
  );

  return { projects, loading, error, refresh, addProject };
}

// One project with its milestones, and the actions that change them
export function useProject(projectId: string) {
  const [project, setProject] = useState<ProjectWithStats | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([getProject(projectId), getMilestones(projectId)]);
      setProject(p);
      setMilestones(m);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the project");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const editProject = useCallback(
    async (input: ProjectFormData) => {
      await updateProject(projectId, input);
      await refresh();
    },
    [projectId, refresh]
  );
  const removeProject = useCallback(() => deleteProject(projectId), [projectId]);
  const addMilestone = useCallback(
    async (input: MilestoneFormData) => {
      await createMilestone(projectId, input);
      await refresh();
    },
    [projectId, refresh]
  );
  const changeMilestone = useCallback(
    async (id: string, status: MilestoneStatus) => {
      await setMilestoneStatus(id, status);
      await refresh();
    },
    [refresh]
  );
  const removeMilestone = useCallback(
    async (id: string) => {
      await deleteMilestone(id);
      await refresh();
    },
    [refresh]
  );

  return { project, milestones, loading, error, editProject, removeProject, addMilestone, changeMilestone, removeMilestone };
}
