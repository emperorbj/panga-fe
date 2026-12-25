"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ActivityIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  LogOutIcon,
  MoonIcon,
  PlusIcon,
  RadarIcon,
  SettingsIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"
import { motion } from "motion/react"
import { useTheme } from "next-themes"

import { LogoMark } from "@/components/brand/logo"
import { CreateWorkspaceDialog } from "@/components/shell/create-workspace"
import { useWorkspace } from "@/components/shell/workspace-context"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { useLogout } from "@/hooks/use-logout"
import { useSwitchTheme } from "@/hooks/use-switch-theme"
import { useApis } from "@/lib/api/queries"
import { ROLE_LABELS } from "@/lib/format"

export function AppSidebar() {
  const { workspace, isOwner, canEdit, openAddApi } = useWorkspace()
  const apis = useApis(workspace.id)
  const base = `/w/${workspace.id}`

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <WorkspaceMenu />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-0.5">
            <NavItem href={base} icon={<RadarIcon />} label="Overview" exact />
            <NavItem href={`${base}/team`} icon={<UsersIcon />} label="Team" />
            {isOwner && (
              <NavItem
                href={`${base}/activity`}
                icon={<ActivityIcon />}
                label="Activity"
              />
            )}
            <NavItem
              href={`${base}/settings`}
              icon={<SettingsIcon />}
              label="Settings"
            />
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>APIs</SidebarGroupLabel>
          {canEdit && (
            <SidebarGroupAction aria-label="Add an API" onClick={openAddApi}>
              <PlusIcon />
            </SidebarGroupAction>
          )}
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {apis.isPending &&
                [0, 1, 2].map((key) => <SidebarMenuSkeleton key={key} />)}
              {apis.data?.map(({ id, name }) => (
                <NavItem
                  key={id}
                  href={`${base}/apis/${id}`}
                  icon={
                    <span className="flex size-4 items-center justify-center rounded-[4px] bg-foreground/10 text-[10px] font-semibold uppercase">
                      {[...name][0]}
                    </span>
                  }
                  label={name}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <UserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function NavItem({
  href,
  icon,
  label,
  exact,
}: {
  href: string
  icon: React.ReactNode
  label: string
  exact?: boolean
}) {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const isActive =
    pathname === href || (!exact && pathname.startsWith(`${href}/`))
  return (
    <SidebarMenuItem>
      {isActive && (
        <motion.span
          layoutId="nav-active"
          className="absolute inset-0 rounded-md bg-sidebar-accent"
          transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
        />
      )}
      <SidebarMenuButton
        isActive={isActive}
        tooltip={label}
        className="relative data-active:bg-transparent"
        render={
          <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            onClick={() => setOpenMobile(false)}
          />
        }
      >
        {icon}
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function WorkspaceMenu() {
  const { me, workspace } = useWorkspace()
  const router = useRouter()
  const [creating, setCreating] = React.useState(false)

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" aria-label="Switch workspace" />
            }
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <LogoMark className="size-4.5" />
            </span>
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate font-medium text-foreground">
                {workspace.name}
              </span>
              <span className="text-xs">{ROLE_LABELS[workspace.role]}</span>
            </span>
            <ChevronsUpDownIcon className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
              {me.workspaces.map(({ id, name }) => (
                <DropdownMenuItem
                  key={id}
                  onClick={() => router.push(`/w/${id}`)}
                >
                  <span className="truncate">{name}</span>
                  {id === workspace.id && <CheckIcon className="ml-auto" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setCreating(true)}>
              <PlusIcon /> New workspace
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/join")}>
              <UsersIcon /> Join with a token
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      <CreateWorkspaceDialog open={creating} onOpenChange={setCreating} />
    </SidebarMenu>
  )
}

function UserMenu() {
  const { me, workspace } = useWorkspace()
  const router = useRouter()
  const { resolvedTheme } = useTheme()
  const switchTheme = useSwitchTheme()
  const logout = useLogout()
  const isDark = resolvedTheme === "dark"

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" aria-label="Your account" />}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-sm font-medium text-foreground uppercase">
              {me.email[0]}
            </span>
            <span className="min-w-0 flex-1 truncate">{me.email}</span>
            <ChevronsUpDownIcon className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="min-w-56">
            <DropdownMenuItem
              onClick={() => router.push(`/w/${workspace.id}/account`)}
            >
              <UserIcon /> Account and security
            </DropdownMenuItem>
            <DropdownMenuItem onClick={switchTheme}>
              {isDark ? <SunIcon /> : <MoonIcon />}
              {isDark ? "Light theme" : "Dark theme"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => logout.mutate()}>
              <LogOutIcon /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
