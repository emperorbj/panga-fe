"use client"

import Link from "next/link"
import { CircleCheckIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { TwoFactor } from "@/components/account/two-factor"
import { LabelSelect } from "@/components/shared/form"
import { PageHeader } from "@/components/shared/page"
import { SettingsSection } from "@/components/shared/settings-section"
import { LogoutButton } from "@/components/shell/logout-button"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button, buttonVariants } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useResendConfirmation } from "@/lib/api/queries"
import { formatDate } from "@/lib/format"

export function AccountView() {
  const { me } = useWorkspace()
  const { theme, setTheme } = useTheme()
  const resend = useResendConfirmation()

  return (
    <div className="space-y-10">
      <PageHeader
        title="Account and security"
        description={`With panga since ${formatDate(me.createdAt)}`}
      />
      <div className="divide-y">
        <SettingsSection
          title="Email"
          description="Alerts about serious findings go here."
        >
          <p className="font-medium break-all">{me.email}</p>
          {me.emailConfirmed ? (
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
              <CircleCheckIcon className="size-4 text-good-ink" /> Confirmed
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                Not confirmed yet, so you get no alerts.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/confirm-email" className={buttonVariants()}>
                  Enter token
                </Link>
                <Button
                  variant="outline"
                  disabled={resend.isPending}
                  onClick={() =>
                    resend.mutate(undefined, {
                      onSuccess: ({ emailSent }) =>
                        emailSent
                          ? toast.success(`We sent a new token to ${me.email}`)
                          : toast.error(
                              "The email could not be sent. Try again later."
                            ),
                    })
                  }
                >
                  {resend.isPending && <Spinner />} Send a new token
                </Button>
              </div>
            </>
          )}
        </SettingsSection>
        <SettingsSection
          title="Two-factor login"
          description="Asks for a code from your phone when you log in."
        >
          <TwoFactor />
        </SettingsSection>
        <SettingsSection title="Theme">
          <LabelSelect
            aria-label="Theme"
            className="w-48"
            labels={{
              system: "Same as my device",
              light: "Light",
              dark: "Dark",
            }}
            value={(theme ?? "system") as "system" | "light" | "dark"}
            onChange={setTheme}
          />
        </SettingsSection>
        <SettingsSection title="This device">
          <LogoutButton />
        </SettingsSection>
      </div>
    </div>
  )
}
