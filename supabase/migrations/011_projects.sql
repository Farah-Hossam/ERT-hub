-- ERT Hub: projects and milestones (run after 001 to 010).
-- A project has an owner, an optional team, dates, milestones and tasks.
-- Progress is the average progress of its tasks.
-- Who sees a project: its creator and owner, the top board, the team it belongs to,
-- and anyone who can see at least one of its tasks.
-- Who manages it: its creator, operations and admins, and the managers of its team.

create type public.project_status as enum ('planned', 'active', 'on_hold', 'completed', 'archived');
create type public.milestone_status as enum ('pending', 'done');

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  description text,
  status public.project_status not null default 'active',
  team_id uuid references public.teams(id) on delete set null,
  owner_id uuid default auth.uid() references public.profiles(id) on delete set null,
  start_date date,
  end_date date,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index projects_team_idx on public.projects (team_id);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  description text,
  target_date date not null,
  status public.milestone_status not null default 'pending',
  responsible_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index milestones_project_idx on public.milestones (project_id);

alter table public.tasks add column project_id uuid references public.projects(id) on delete set null;
create index tasks_project_idx on public.tasks (project_id);

create function public.can_view_task(p_task uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks t
    where t.id = p_task and (
      t.assignee_id = (select auth.uid())
      or public.is_task_assignee(t.id)
      or t.created_by = (select auth.uid())
      or public.is_top_board()
      or (t.team_id is not null and public.can_view_team_tasks(t.team_id))
    )
  );
$$;

create function public.can_view_project(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project and (
      p.created_by = (select auth.uid())
      or p.owner_id = (select auth.uid())
      or public.is_top_board()
      or (p.team_id is not null and public.can_view_team_tasks(p.team_id))
      or exists (select 1 from public.tasks t where t.project_id = p.id and public.can_view_task(t.id))
    )
  );
$$;

create function public.can_manage_project(p_project uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project and (
      p.created_by = (select auth.uid())
      or public.has_role(array['operations','admin']::public.user_role[])
      or (p.team_id is not null and public.can_manage_team(p.team_id))
    )
  );
$$;

-- Numbers worked out from ALL of a project's tasks, so everyone sees the same progress
create function public.project_stats(p_project uuid default null)
returns table (project_id uuid, task_count integer, completed_count integer, overdue_count integer, avg_progress integer)
language sql stable security definer set search_path = '' as $$
  select p.id,
         count(t.id)::integer,
         (count(t.id) filter (where t.status = 'completed'))::integer,
         (count(t.id) filter (where t.status <> 'completed' and t.due_date < current_date))::integer,
         case when count(t.id) = 0 then null else round(avg(t.progress))::integer end
  from public.projects p
  left join public.tasks t on t.project_id = p.id
  where (p_project is null or p.id = p_project) and public.can_view_project(p.id)
  group by p.id;
$$;

revoke execute on function public.can_view_task(uuid), public.can_view_project(uuid),
  public.can_manage_project(uuid), public.project_stats(uuid) from public, anon;
grant execute on function public.can_view_task(uuid), public.can_view_project(uuid),
  public.can_manage_project(uuid), public.project_stats(uuid) to authenticated;

alter table public.projects enable row level security;
alter table public.milestones enable row level security;

create policy "See projects you are part of" on public.projects for select to authenticated
  using (public.can_view_project(id));
create policy "Create projects for teams you manage" on public.projects for insert to authenticated
  with check (created_by = (select auth.uid()) and (
    public.has_role(array['operations','admin']::public.user_role[])
    or (team_id is not null and public.can_manage_team(team_id))));
create policy "Edit projects you manage" on public.projects for update to authenticated
  using (public.can_manage_project(id))
  with check (public.has_role(array['operations','admin']::public.user_role[])
    or (team_id is not null and public.can_manage_team(team_id)));
create policy "Delete your own projects, or any as operations or admin" on public.projects for delete to authenticated
  using (created_by = (select auth.uid()) or public.has_role(array['operations','admin']::public.user_role[]));

create policy "See milestones of projects you can see" on public.milestones for select to authenticated
  using (public.can_view_project(project_id));
create policy "Managers add milestones" on public.milestones for insert to authenticated
  with check (public.can_manage_project(project_id));
create policy "Managers edit milestones" on public.milestones for update to authenticated
  using (public.can_manage_project(project_id)) with check (public.can_manage_project(project_id));
create policy "Managers delete milestones" on public.milestones for delete to authenticated
  using (public.can_manage_project(project_id));

grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.milestones to authenticated;

create function public.projects_before_update() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'The creator of a project cannot be changed';
  end if;
  new.updated_at = now();
  return new;
end; $$;
create trigger projects_before_update before update on public.projects
  for each row execute function public.projects_before_update();

-- A task can only be put into a project you can see
create function public.tasks_check_project() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.project_id is not null
     and (tg_op = 'INSERT' or new.project_id is distinct from old.project_id)
     and (select auth.uid()) is not null
     and not public.can_view_project(new.project_id) then
    raise exception 'You can only add tasks to projects you can see';
  end if;
  return new;
end; $$;
create trigger tasks_check_project before insert or update on public.tasks
  for each row execute function public.tasks_check_project();

-- Same rules as before; now a task's project is protected too
create or replace function public.tasks_before_update() returns trigger language plpgsql set search_path = '' as $$
declare
  uid uuid := auth.uid();
  is_manager boolean;
begin
  if uid is not null then
    is_manager := public.has_role(array['operations','admin']::public.user_role[])
      or (old.team_id is not null and public.can_manage_team(old.team_id));
    if new.team_id is distinct from old.team_id
       and not (public.has_role(array['operations','admin']::public.user_role[])
                or (new.team_id is not null and public.can_manage_team(new.team_id))) then
      raise exception 'You can only move a task to a team you manage';
    end if;
    if old.created_by is distinct from uid and not is_manager then
      if (new.title, new.description, new.priority, new.assignee_id, new.department_id,
          new.team_id, new.project_id, new.start_date, new.due_date, new.created_by)
         is distinct from
         (old.title, old.description, old.priority, old.assignee_id, old.department_id,
          old.team_id, old.project_id, old.start_date, old.due_date, old.created_by) then
        raise exception 'You can only change the status and progress of tasks assigned to you';
      end if;
    end if;
  end if;
  new.updated_at = now();
  return new;
end; $$;
