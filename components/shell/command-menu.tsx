"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  ActivityIcon,
  BoxIcon,
  BugIcon,
  MoonIcon,
  PlusIcon,
  RadarIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"

import { useWorkspace } from "@/components/shell/workspace-context"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { useSwitchTheme } from "@/hooks/use-switch-theme"
import { useApis } from "@/lib/api/queries"
import { hostOf } from "@/lib/format"

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const { me, workspace, isOwner, canEdit, openAddApi } = useWorkspace()
  const switchTheme = useSwitchTheme()
  const apis = useApis(workspace.id)
  const base = `/w/${workspace.id}`

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onOpenChange])

  const run = (action: () => void) => () => {
    onOpenChange(false)
    action()
  }
  const goTo = (href: string) => run(() => router.push(href))

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Find an API, a page or an action"
    >
      <Command>
        <CommandInput placeholder="Find an API, a page or an action" />
        <CommandList>
          <CommandEmpty>Nothing matches. Try another word.</CommandEmpty>
          {!!apis.data?.length && (
            <CommandGroup heading="APIs">
              {apis.data.map(({ id, name, baseUrl }) => (
                <React.Fragment key={id}>
                  <CommandItem
                    value={`${name} ${baseUrl} ${id}`}
                    onSelect={goTo(`${base}/apis/${id}`)}
                  >
                    <BoxIcon /> {name}
                    <span className="truncate font-mono text-xs text-muted-foreground">
                      {hostOf(baseUrl)}
                    </span>
                  </CommandItem>
                  <CommandItem
                    value={`${name} findings ${id}`}
                    onSelect={goTo(`${base}/apis/${id}/findings`)}
                  >
                    <BugIcon /> {name} findings
                  </CommandItem>
                </React.Fragment>
              ))}
            </CommandGroup>
          )}
          <CommandGroup heading="Go to">
            <CommandItem onSelect={goTo(base)}>
              <RadarIcon /> Overview
            </CommandItem>
            <CommandItem onSelect={goTo(`${base}/team`)}>
              <UsersIcon /> Team
            </CommandItem>
            {isOwner && (
              <CommandItem onSelect={goTo(`${base}/activity`)}>
                <ActivityIcon /> Activity
              </CommandItem>
            )}
            <CommandItem onSelect={goTo(`${base}/settings`)}>
              <SettingsIcon /> Workspace settings
            </CommandItem>
            <CommandItem onSelect={goTo(`${base}/account`)}>
              <UserIcon /> Account and security
            </CommandItem>
            {me.workspaces
              .filter(({ id }) => id !== workspace.id)
              .map(({ id, name }) => (
                <CommandItem
                  key={id}
                  value={`switch to ${name} ${id}`}
                  onSelect={goTo(`/w/${id}`)}
                >
                  <RadarIcon /> Switch to {name}
                </CommandItem>
              ))}
          </CommandGroup>
          <CommandGroup heading="Do">
            {canEdit && (
              <CommandItem onSelect={run(openAddApi)}>
                <PlusIcon /> Add an API
              </CommandItem>
            )}
            <CommandItem onSelect={run(switchTheme)}>
              <MoonIcon /> Switch theme
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
