"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { formatDueDate } from "@/features/tasks/utils";
import { toDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Milestone, MilestoneFormData, MilestoneStatus } from "../types/project.types";

interface MilestoneListProps {
  milestones: Milestone[];
  canManage: boolean;
  onAdd: (input: MilestoneFormData) => Promise<void>;
  onChangeStatus: (id: string, status: MilestoneStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function MilestoneList({ milestones, canManage, onAdd, onChangeStatus, onDelete }: MilestoneListProps) {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [formError, setFormError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const today = toDateKey(new Date());
  const doneCount = milestones.filter((m) => m.status === "done").length;

  async function run(action: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !date) {
      setFormError("Give the milestone a name and a date");
      return;
    }
    setFormError(undefined);
    await run(async () => {
      await onAdd({ name, target_date: date });
      setName("");
      setDate("");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {milestones.length === 0 ? "No milestones yet." : `${doneCount} of ${milestones.length} milestones reached`}
      </p>

      {milestones.length > 0 && (
        <Card padding="sm">
          <ul className="divide-y divide-border">
            {milestones.map((m) => {
              const done = m.status === "done";
              const late = !done && m.target_date < today;
              return (
                <li key={m.id} className="flex items-center gap-3 px-2 py-3">
                  <button type="button" disabled={!canManage || busy}
                    onClick={() => run(() => onChangeStatus(m.id, done ? "pending" : "done"))}
                    aria-label={done ? "Mark as not reached" : "Mark as reached"}
                    className={cn("shrink-0 disabled:cursor-default", done ? "text-green-600 dark:text-green-400" : "text-muted hover:text-foreground")}>
                    {done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium", done && "text-muted line-through")}>{m.name}</p>
                    <p className={cn("text-xs", late ? "font-medium text-red-600 dark:text-red-400" : "text-muted")}>
                      {formatDueDate(m.target_date)}{late ? ", overdue" : ""}
                    </p>
                  </div>
                  {canManage && (confirmId === m.id ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="destructive" size="sm" disabled={busy} onClick={() => run(() => onDelete(m.id))}>Delete</Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>No</Button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(m.id)} aria-label={`Delete ${m.name}`}
                      className="shrink-0 rounded-md p-1.5 text-muted hover:bg-surface-secondary hover:text-foreground">
                      <Trash2 size={16} />
                    </button>
                  ))}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {canManage && (
        <Card>
          <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
            <div className="flex-1">
              <Input label="New milestone" placeholder="Design freeze" value={name}
                onChange={(e) => setName(e.target.value)} error={formError} />
            </div>
            <div className="sm:w-44">
              <Input label="Target date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <Button type="submit" loading={busy}>Add</Button>
          </form>
        </Card>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
