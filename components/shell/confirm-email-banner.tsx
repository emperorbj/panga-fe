"use client"

import Link from "next/link"
import { MailWarningIcon } from "lucide-react"

import { useWorkspace } from "@/components/shell/workspace-context"

export function ConfirmEmailBanner() {
  const { me, workspace } = useWorkspace()
  if (me.emailConfirmed) {
    return null
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-medium/10 px-4 py-2.5 text-sm sm:px-6">
      <MailWarningIcon className="size-4 shrink-0" />
      <p className="flex-1 sm:flex-none">
        Confirm your email to get alerts and to invite people by email.
      </p>
      <span className="flex w-full gap-4 pl-7 font-medium sm:w-auto sm:pl-0">
        <Link href="/confirm-email" className="underline underline-offset-4">
          Enter token
        </Link>
        <Link
          href={`/w/${workspace.id}/account`}
          className="underline underline-offset-4"
        >
          Send a new one
        </Link>
      </span>
    </div>
  )
}
