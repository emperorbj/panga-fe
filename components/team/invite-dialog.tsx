"use client"

import * as React from "react"
import { UserPlusIcon } from "lucide-react"

import { CopyButton } from "@/components/shared/copy-button"
import {
  FormError,
  LabelSelect,
  SubmitButton,
  TextField,
} from "@/components/shared/form"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { useInvite } from "@/lib/api/queries"
import { emailSchema } from "@/lib/validation"

export function InviteDialog() {
  const [open, setOpen] = React.useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <UserPlusIcon /> Invite someone
      </DialogTrigger>
      <DialogContent>
        {/* Starts fresh each time, because the dialog removes it on close. */}
        <InviteForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function InviteForm({ onDone }: { onDone: () => void }) {
  const { me, workspace } = useWorkspace()
  const invite = useInvite(workspace.id)
  const [role, setRole] = React.useState<"MEMBER" | "VIEWER">("MEMBER")
  const [email, setEmail] = React.useState("")
  const [emailError, setEmailError] = React.useState<string>()

  if (invite.data) {
    const link = `${window.location.origin}/join#token=${invite.data.token}`
    const sent = invite.data.emailSent
    return (
      <>
        <DialogHeader>
          <DialogTitle>
            {sent ? "Invitation sent" : "Share this link"}
          </DialogTitle>
          <DialogDescription>
            {sent
              ? `We sent a token to ${email.trim()}. You can also share this link.`
              : email.trim()
                ? "The email could not be sent, so share this link yourself."
                : "Send it to the person you want to invite."}{" "}
            It works once, for 7 days, and is only shown now.
          </DialogDescription>
        </DialogHeader>
        <code className="rounded-lg border bg-muted/50 p-3 font-mono text-[13px] break-all">
          {link}
        </code>
        <div className="flex gap-2">
          <CopyButton text={link} variant="default">
            Copy link
          </CopyButton>
          <Button variant="outline" onClick={onDone}>
            Done
          </Button>
        </div>
      </>
    )
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const address = email.trim()
        const check = address ? emailSchema.safeParse(address) : undefined
        if (check && !check.success) {
          setEmailError(check.error.issues[0].message)
          return
        }
        setEmailError(undefined)
        invite.mutate({ role, ...(address && { email: address }) })
      }}
    >
      <DialogHeader className="mb-5">
        <DialogTitle>Invite someone to {workspace.name}</DialogTitle>
        <DialogDescription>
          You get a link to share. With an email, we send the invitation too.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="invite-role">Role</FieldLabel>
          <LabelSelect
            id="invite-role"
            className="w-full"
            labels={{
              MEMBER: "Member, can change APIs and run scans",
              VIEWER: "Viewer, can only look",
            }}
            value={role}
            onChange={setRole}
          />
        </Field>
        <TextField
          label="Email (optional)"
          type="email"
          disabled={!me.emailConfirmed}
          hint={
            me.emailConfirmed
              ? "Leave empty to only get a link."
              : "Confirm your own email first. You can still get a link."
          }
          error={emailError}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormError error={invite.error} />
        <SubmitButton pending={invite.isPending} className="w-fit">
          Create invitation
        </SubmitButton>
      </FieldGroup>
    </form>
  )
}
