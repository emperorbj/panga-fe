"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"

import { useWorkspace } from "@/components/shell/workspace-context"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { useApis } from "@/lib/api/queries"

const PAGES: Record<string, string> = {
  team: "Team",
  activity: "Activity",
  settings: "Settings",
  account: "Account",
}

export function Crumbs() {
  const { workspace } = useWorkspace()
  const { apiId, scanId } = useParams<{ apiId?: string; scanId?: string }>()
  const pathname = usePathname()
  const apis = useApis(workspace.id)
  const base = `/w/${workspace.id}`

  const crumbs = [{ href: base, label: "Overview" }]
  if (apiId) {
    const name = apis.data?.find(({ id }) => id === apiId)?.name ?? "API"
    crumbs.push({ href: `${base}/apis/${apiId}`, label: name })
    if (scanId) {
      crumbs.push(
        { href: `${base}/apis/${apiId}/scans`, label: "Scans" },
        { href: pathname, label: "Scan" }
      )
    }
  } else {
    const page = PAGES[pathname.split("/")[3]]
    if (page) crumbs.splice(0, 1, { href: pathname, label: page })
  }

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map(({ href, label }, index) =>
          index === crumbs.length - 1 ? (
            <BreadcrumbItem key={href} className="min-w-0">
              <BreadcrumbPage className="truncate font-medium">
                {label}
              </BreadcrumbPage>
            </BreadcrumbItem>
          ) : (
            <React.Fragment key={href}>
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbLink
                  render={<Link href={href} />}
                  className="truncate"
                >
                  {label}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </React.Fragment>
          )
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
