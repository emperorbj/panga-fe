"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { SearchIcon, SearchXIcon } from "lucide-react"

import { AddApiDialog } from "@/components/apis/add-api-dialog"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { CommandMenu } from "@/components/shell/command-menu"
import { ConfirmEmailBanner } from "@/components/shell/confirm-email-banner"
import { Crumbs } from "@/components/shell/crumbs"
import { WorkspaceProvider } from "@/components/shell/workspace-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useMe } from "@/lib/api/queries"
import { saveLastWorkspace } from "@/lib/last-workspace"

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const me = useMe()
  const [commandOpen, setCommandOpen] = React.useState(false)
  const [addApiOpen, setAddApiOpen] = React.useState(false)
  const workspace = me.data?.workspaces.find(({ id }) => id === workspaceId)
  const exists = workspace !== undefined

  React.useEffect(() => {
    if (exists) saveLastWorkspace(workspaceId)
  }, [exists, workspaceId])

  if (!me.data) {
    return me.isError ? (
      <main className="flex min-h-svh items-center">
        <ErrorState error={me.error} onRetry={me.refetch} what="your account" />
      </main>
    ) : (
      <ShellSkeleton />
    )
  }
  if (!workspace) {
    return (
      <main className="flex min-h-svh items-center">
        <EmptyState
          icon={SearchXIcon}
          title="Workspace not found"
          description="It may not exist, or you may no longer be a member."
        >
          <Link href="/w" className={buttonVariants()}>
            Go to my workspaces
          </Link>
        </EmptyState>
      </main>
    )
  }

  return (
    <WorkspaceProvider
      value={{
        me: me.data,
        workspace,
        isOwner: workspace.role === "OWNER",
        canEdit: workspace.role !== "VIEWER",
        openAddApi: () => setAddApiOpen(true),
      }}
    >
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <div className="sticky top-0 z-10 flex h-13 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:px-5">
            <SidebarTrigger />
            <Crumbs />
            <Button
              variant="outline"
              className="ml-auto text-muted-foreground"
              onClick={() => setCommandOpen(true)}
              aria-label="Search"
            >
              <SearchIcon />
              <span className="hidden sm:inline">Search</span>
              <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
            </Button>
          </div>
          <ConfirmEmailBanner />
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
      <AddApiDialog open={addApiOpen} onOpenChange={setAddApiOpen} />
    </WorkspaceProvider>
  )
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-svh" role="status" aria-label="Loading">
      <div className="hidden w-64 shrink-0 border-r bg-sidebar p-4 md:block">
        <Skeleton className="h-10 w-full" />
        <div className="mt-8 space-y-3">
          {[70, 50, 60, 55].map((width) => (
            <Skeleton
              key={width}
              className="h-5"
              style={{ width: `${width}%` }}
            />
          ))}
        </div>
      </div>
      <div className="flex-1">
        <div className="flex h-13 items-center justify-between border-b px-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-8">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    </div>
  )
}
