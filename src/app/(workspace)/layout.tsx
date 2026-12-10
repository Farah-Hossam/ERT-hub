import type { ReactNode } from "react";
import { InactiveGuard } from "@/components/layout/InactiveGuard";
import { WorkspaceLayout } from "@/components/layout/WorkspaceLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <InactiveGuard>
      <WorkspaceLayout>{children}</WorkspaceLayout>
    </InactiveGuard>
  );
}
