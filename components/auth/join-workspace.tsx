"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { AuthHeading } from "@/components/auth/auth-heading"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { ErrorState } from "@/components/shared/states"
import { buttonVariants } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { useLinkToken } from "@/hooks/use-link-token"
import { errorStatus } from "@/lib/api/errors"
import { useAcceptInvitation, useMe } from "@/lib/api/queries"
import { cn } from "@/lib/utils"

export function JoinWorkspace() {
  const router = useRouter()
  const me = useMe()
  const accept = useAcceptInvitation()
  const { token, setToken, forget } = useLinkToken("panga-invitation")

  if (me.isPending || token === null) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-8 h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }

  if (!me.data) {
    if (errorStatus(me.error) !== 401) {
      return (
        <ErrorState error={me.error} onRetry={me.refetch} what="your account" />
      )
    }
    return (
      <div>
        <AuthHeading title="You are invited">
          Log in or create an account to join the workspace. We keep your
          invitation in this tab.
        </AuthHeading>
        <div className="grid gap-3">
          <Link
            href="/register?next=/join"
            className={cn(buttonVariants(), "h-10")}
          >
            Create an account
          </Link>
          <Link
            href="/login?next=/join"
            className={cn(buttonVariants({ variant: "outline" }), "h-10")}
          >
            Log in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        accept.mutate(token.trim(), {
          onSuccess: (workspace) => {
            forget()
            toast.success(`You joined ${workspace.name}`)
            router.replace(`/w/${workspace.id}`)
          },
        })
      }}
    >
      <AuthHeading title="Join a workspace">
        You are logged in as {me.data.email}.
      </AuthHeading>
      <FieldGroup>
        <TextField
          label="Invitation token"
          hint="From the invitation link or email. It works once."
          className="h-10 font-mono"
          autoComplete="off"
          value={token}
          onChange={(event) => setToken(event.target.value)}
        />
        <FormError error={accept.error} />
        <SubmitButton
          pending={accept.isPending || accept.isSuccess}
          disabled={!token.trim()}
          className="h-10"
        >
          Join workspace
        </SubmitButton>
        <Link
          href="/w"
          className={cn(buttonVariants({ variant: "ghost" }), "h-10")}
        >
          Go to my workspaces
        </Link>
      </FieldGroup>
    </form>
  )
}
