import type { Metadata } from "next"

import { JoinWorkspace } from "@/components/auth/join-workspace"

export const metadata: Metadata = {
  title: "Join a workspace",
  robots: { index: false },
}

export default function JoinPage() {
  return <JoinWorkspace />
}
