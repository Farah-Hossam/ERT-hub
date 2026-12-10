"use client";

import { useEffect, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { createClient } from "@/lib/supabase/client";

// If someone has been marked inactive, sign them out and tell them why.
// (The database already hides all team data from them; this makes it clear.)
export function InactiveGuard({ children }: { children: ReactNode }) {
  const { profile } = useCurrentUser();
  const inactive = !!profile && !profile.is_active;

  useEffect(() => {
    if (inactive) createClient().auth.signOut();
  }, [inactive]);

  if (!inactive) return <>{children}</>;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-sm text-center">
        <h1 className="text-xl font-bold">Account not active</h1>
        <p className="mt-2 text-sm text-muted">
          Your ERT Hub account is no longer active. If you think this is a mistake,
          please contact the team&apos;s operations.
        </p>
        <a
          href="/login"
          className="mt-4 inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-surface-secondary"
        >
          Back to login
        </a>
      </Card>
    </main>
  );
}
