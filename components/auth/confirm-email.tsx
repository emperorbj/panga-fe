"use client"

import Link from "next/link"
import { CircleCheckIcon } from "lucide-react"

import { AuthHeading } from "@/components/auth/auth-heading"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { buttonVariants } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useLinkToken } from "@/hooks/use-link-token"
import { useConfirmEmail } from "@/lib/api/queries"
import { cn } from "@/lib/utils"

export function ConfirmEmail() {
  const confirm = useConfirmEmail()
  const { token, setToken, forget } = useLinkToken("panga-confirmation")

  if (confirm.isSuccess) {
    return (
      <div>
        <CircleCheckIcon className="mb-5 size-10 text-good-ink" />
        <AuthHeading title="Email confirmed">
          Panga can now send you alerts, and you can invite people by email.
        </AuthHeading>
        <Link href="/w" className={cn(buttonVariants(), "h-10 w-full")}>
          Continue
        </Link>
      </div>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        confirm.mutate((token ?? "").trim(), { onSuccess: forget })
      }}
    >
      <AuthHeading title="Confirm your email">
        Paste the token from the email we sent you. It works for 24 hours.
      </AuthHeading>
      <FieldGroup>
        <TextField
          label="Token"
          className="h-10 font-mono"
          autoComplete="off"
          autoFocus
          value={token ?? ""}
          onChange={(event) => setToken(event.target.value)}
        />
        <FormError error={confirm.error} />
        <SubmitButton
          pending={confirm.isPending}
          disabled={!token?.trim()}
          className="h-10"
        >
          Confirm email
        </SubmitButton>
      </FieldGroup>
    </form>
  )
}
