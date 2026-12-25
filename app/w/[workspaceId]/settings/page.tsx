import type { Metadata } from "next"

import { WorkspaceSettings } from "@/components/team/workspace-settings"

export const metadata: Metadata = { title: "Workspace settings" }

export default function Page() {
  return <WorkspaceSettings />
}
