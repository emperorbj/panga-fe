"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { ArrowLeftIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { AuthHeading } from "@/components/auth/auth-heading"
import { CodeInput } from "@/components/auth/code-input"
import { PasswordField } from "@/components/auth/password-field"
import { useSlash } from "@/components/fx/slash-transition"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { login } from "@/lib/api/client"
import { safeNext } from "@/lib/safe-next"
import { emailSchema } from "@/lib/validation"

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(128),
})
type Values = z.infer<typeof schema>

const needsCode = (error: unknown) =>
  isAxiosError(error) && error.response?.data?.errorCode === "mfa_required"

export function LoginForm() {
  const router = useRouter()
  const client = useQueryClient()
  const slash = useSlash()
  const next = safeNext(useSearchParams().get("next"))
  const [askCode, setAskCode] = React.useState(false)
  const [code, setCode] = React.useState("")
  const [useRecovery, setUseRecovery] = React.useState(false)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })
  const { errors } = form.formState

  const mutation = useMutation({
    meta: { showsOwnError: true },
    mutationFn: login,
    onSuccess: async () => {
      client.clear() // it could be from someone else
      await slash()
      router.replace(next)
    },
    onError: (error) => {
      if (needsCode(error)) {
        setAskCode(true)
      } else {
        setCode("")
      }
    },
  })
  // Stays busy while the next page loads.
  const pending = mutation.isPending || mutation.isSuccess

  const sendCode = (value: string) =>
    mutation.mutate({ ...form.getValues(), code: value.trim() })

  return (
    <AnimatePresence mode="wait" initial={false}>
      {askCode ? (
        <motion.form
          key="code"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2 }}
          onSubmit={(event) => {
            event.preventDefault()
            sendCode(code)
          }}
        >
          <AuthHeading title="Enter your code">
            {useRecovery
              ? "Use one of the recovery codes you saved. Each one works once."
              : "Open your authenticator app and type the 6 digits it shows for panga."}
          </AuthHeading>
          <FieldGroup>
            {useRecovery ? (
              <TextField
                key="recovery"
                label="Recovery code"
                autoFocus
                autoComplete="off"
                maxLength={20}
                className="h-10 font-mono"
                placeholder="7KQ2M-XW9RT"
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
            ) : (
              <CodeInput
                value={code}
                onChange={setCode}
                onComplete={sendCode}
                disabled={pending}
              />
            )}
            <FormError
              error={needsCode(mutation.error) ? null : mutation.error}
            />
            <SubmitButton
              pending={pending}
              disabled={useRecovery ? !code.trim() : code.length < 6}
              className="h-10"
            >
              Log in
            </SubmitButton>
          </FieldGroup>
          <div className="mt-5 flex justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAskCode(false)
                setCode("")
                mutation.reset()
              }}
            >
              <ArrowLeftIcon /> Back
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setUseRecovery(!useRecovery)
                setCode("")
              }}
            >
              {useRecovery ? "Use the app instead" : "Use a recovery code"}
            </Button>
          </div>
        </motion.form>
      ) : (
        <motion.form
          key="password"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.2 }}
          noValidate
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        >
          <AuthHeading title="Welcome back">
            New to panga?{" "}
            <Link
              href={`/register?next=${encodeURIComponent(next)}`}
              className="font-medium text-link hover:underline"
            >
              Create an account
            </Link>
          </AuthHeading>
          <FieldGroup>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              autoFocus
              className="h-10"
              error={errors.email?.message}
              {...form.register("email")}
            />
            <PasswordField
              autoComplete="current-password"
              error={errors.password?.message}
              {...form.register("password")}
            />
            <FormError error={mutation.error} />
            <SubmitButton pending={pending} className="h-10">
              Log in
            </SubmitButton>
          </FieldGroup>
        </motion.form>
      )}
    </AnimatePresence>
  )
}
