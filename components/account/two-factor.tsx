"use client"

import * as React from "react"
import { CircleCheckIcon, DownloadIcon } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { toast } from "sonner"

import { CodeInput } from "@/components/auth/code-input"
import { PasswordField } from "@/components/auth/password-field"
import { CodeLine, CopyButton } from "@/components/shared/copy-button"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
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
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { useLogout } from "@/hooks/use-logout"
import {
  useConfirmTwoFactor,
  useDisableTwoFactor,
  useEnrollTwoFactor,
} from "@/lib/api/queries"

export function TwoFactor() {
  const { me } = useWorkspace()
  return me.twoFactorEnabled ? <TurnOff /> : <TurnOn />
}

function TurnOn() {
  const [open, setOpen] = React.useState(false)
  // The codes are shown once, so a stray click must not close the dialog.
  const [isLocked, setIsLocked] = React.useState(false)

  return (
    <Dialog open={open} onOpenChange={(next) => !isLocked && setOpen(next)}>
      <DialogTrigger render={<Button />}>Turn on</DialogTrigger>
      <DialogContent showCloseButton={!isLocked}>
        <EnrollSteps onEnabled={() => setIsLocked(true)} />
      </DialogContent>
    </Dialog>
  )
}

function EnrollSteps({ onEnabled }: { onEnabled: () => void }) {
  const enroll = useEnrollTwoFactor()
  const confirm = useConfirmTwoFactor()
  const logout = useLogout()
  const [password, setPassword] = React.useState("")
  const [code, setCode] = React.useState("")

  if (confirm.data) {
    const codes = confirm.data.recoveryCodes
    return (
      <>
        <DialogHeader>
          <DialogTitle>Save your recovery codes</DialogTitle>
          <DialogDescription>
            Each one logs you in once if you lose your phone. They are only
            shown now.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/50 p-4 font-mono text-sm">
          {codes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={codes.join("\n")}>Copy codes</CopyButton>
          <Button
            variant="outline"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([codes.join("\n")]))
              const link = document.createElement("a")
              link.href = url
              link.download = "panga-recovery-codes.txt"
              link.click()
              URL.revokeObjectURL(url)
            }}
          >
            <DownloadIcon /> Download
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Two-factor login is on. Every device was logged out, so log in again
          with a code.
        </p>
        <Button disabled={logout.isPending} onClick={() => logout.mutate()}>
          {logout.isPending && <Spinner />} I saved them, log in again
        </Button>
      </>
    )
  }

  if (enroll.data) {
    const send = (value: string) =>
      confirm.mutate(value, {
        onSuccess: onEnabled,
        onError: () => setCode(""),
      })
    return (
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          send(code)
        }}
      >
        <DialogHeader>
          <DialogTitle>Scan the code</DialogTitle>
          <DialogDescription>
            Open an authenticator app, scan this, then type the 6 digits it
            shows.
          </DialogDescription>
        </DialogHeader>
        <div className="mx-auto rounded-xl border bg-white p-4">
          <QRCodeSVG
            value={enroll.data.uri}
            size={176}
            title="QR code for your authenticator app"
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-medium">Can&apos;t scan? Type this key</p>
          <CodeLine>{enroll.data.secret}</CodeLine>
        </div>
        <CodeInput
          value={code}
          onChange={setCode}
          onComplete={send}
          disabled={confirm.isPending}
        />
        <FormError error={confirm.error} />
        <SubmitButton pending={confirm.isPending} disabled={code.length < 6}>
          Turn on two-factor login
        </SubmitButton>
      </form>
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        enroll.mutate(password)
      }}
    >
      <DialogHeader className="mb-5">
        <DialogTitle>Turn on two-factor login</DialogTitle>
        <DialogDescription>
          First, type your password. You also need an authenticator app on your
          phone.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup>
        <PasswordField
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <FormError error={enroll.error} />
        <SubmitButton pending={enroll.isPending} disabled={!password}>
          Continue
        </SubmitButton>
      </FieldGroup>
    </form>
  )
}

function TurnOff() {
  const disable = useDisableTwoFactor()
  const [code, setCode] = React.useState("")

  return (
    <div>
      <p className="mb-4 flex items-center gap-2 text-sm">
        <CircleCheckIcon className="size-4 text-good-ink" /> Two-factor login is
        on
      </p>
      <Dialog
        onOpenChange={() => {
          disable.reset()
          setCode("")
        }}
      >
        <DialogTrigger render={<Button variant="outline" />}>
          Turn off
        </DialogTrigger>
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              disable.mutate(code.trim(), {
                onSuccess: () => toast.success("Two-factor login is off"),
              })
            }}
          >
            <DialogHeader className="mb-5">
              <DialogTitle>Turn off two-factor login?</DialogTitle>
              <DialogDescription>
                Then only your password protects your account.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <TextField
                label="Code from your app, or a recovery code"
                autoFocus
                autoComplete="one-time-code"
                maxLength={20}
                className="font-mono"
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
              <FormError error={disable.error} />
              <SubmitButton
                variant="destructive"
                pending={disable.isPending}
                disabled={!code.trim()}
              >
                Turn off
              </SubmitButton>
            </FieldGroup>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
