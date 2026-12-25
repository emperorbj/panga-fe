"use client"

import * as React from "react"

import type { Me, MyWorkspace } from "@/lib/api/types"

interface WorkspaceContextValue {
  me: Me
  workspace: MyWorkspace
  isOwner: boolean
  /** Owners and members. Viewers can only look. */
  canEdit: boolean
  openAddApi: () => void
}

const WorkspaceContext = React.createContext<WorkspaceContextValue | null>(null)

export const WorkspaceProvider = WorkspaceContext.Provider

export function useWorkspace(): WorkspaceContextValue {
  const value = React.useContext(WorkspaceContext)
  if (!value) {
    throw new Error("useWorkspace only works inside a workspace page")
  }
  return value
}
