"use client"

import * as React from "react"
import { UnplugIcon } from "lucide-react"

import { EmptyState } from "@/components/shared/states"
import { Button } from "@/components/ui/button"

export default function ErrorPage({ error }: { error: Error }) {
  React.useEffect(() => console.error(error), [error])
  return (
    <main className="flex min-h-svh items-center" role="alert">
      <EmptyState
        icon={UnplugIcon}
        title="This page broke"
        description="It's our mistake, not yours. Reloading often helps."
      >
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </EmptyState>
    </main>
  )
}
