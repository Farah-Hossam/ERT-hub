-- ERT Hub: people marked inactive lose access to the team's data.
-- An inactive person can still sign in (their own profile stays readable, so
-- the app can tell them), but every other table returns nothing to them and
-- they cannot add or change anything. Marking them active again restores
-- everything straight away. Safe to run more than once.

create or replace function public.is_active_user()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select coalesce(
    (select p.is_active from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

revoke execute on function public.is_active_user() from public, anon;
grant execute on function public.is_active_user() to authenticated;

-- A "restrictive" rule is added on top of the existing rules: both must allow
-- the action, so this can only ever take access away.

do $$
declare
  t text;
begin
  foreach t in array array[
    'departments', 'teams', 'team_memberships', 'tasks', 'task_assignees',
    'reports', 'report_task_updates', 'events'
  ] loop
    execute format('drop policy if exists "Inactive people have no access" on public.%I', t);
    execute format(
      'create policy "Inactive people have no access" on public.%I
         as restrictive for all to authenticated
         using (public.is_active_user())
         with check (public.is_active_user())', t);
  end loop;
end $$;

-- Profiles: an inactive person can still read and update their own row only
drop policy if exists "Inactive people have no access" on public.profiles;
create policy "Inactive people have no access"
  on public.profiles
  as restrictive for all to authenticated
  using (public.is_active_user() or id = (select auth.uid()))
  with check (public.is_active_user() or id = (select auth.uid()));
