"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { BladeLoader } from "@/components/brand/blade"
import { Logo } from "@/components/brand/logo"
import { ErrorState } from "@/components/shared/states"
import { CreateWorkspaceForm } from "@/components/shell/create-workspace"
import { LogoutButton } from "@/components/shell/logout-button"
import { useMe } from "@/lib/api/queries"
import { getLastWorkspace } from "@/lib/last-workspace"

/** Opens the workspace you used last, or helps you make one. */
export default function WorkspacesPage() {
  const router = useRouter()
  const me = useMe()
  const workspaces = me.data?.workspaces

  React.useEffect(() => {
    if (workspaces?.length) {
      const last = getLastWorkspace()
      const { id } = workspaces.find(({ id }) => id === last) ?? workspaces[0]
      router.replace(`/w/${id}`)
    }
  }, [workspaces, router])

  return (
    <div className="flex min-h-svh flex-col p-6">
      <div className="flex items-center justify-between">
        <Logo />
        {me.data && <LogoutButton />}
      </div>
      <main className="flex flex-1 items-center justify-center">
        {workspaces?.length === 0 ? (
          <div className="w-full max-w-sm">
            <h1 className="text-3xl font-semibold">Create a workspace</h1>
            <p className="mt-2 mb-8 text-sm text-muted-foreground">
              APIs, findings and people live in a workspace. You are not in one
              right now.
            </p>
            <CreateWorkspaceForm />
          </div>
        ) : me.isError && !me.data ? (
          <ErrorState
            error={me.error}
            onRetry={me.refetch}
            what="your workspaces"
          />
        ) : (
          <div role="status" aria-label="Opening your workspace">
            <BladeLoader cuts={14} className="h-8 w-32" />
          </div>
        )}
      </main>
    </div>
  )
}
