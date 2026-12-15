import type { ReactNode } from "react";

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="bw-workspace">
      <a href="#workspace-content" className="bw-skip-link no-print">Skip to content</a>
      <div id="workspace-content" className="bw-workspace-content" tabIndex={-1}>{children}</div>
    </div>
  );
}
