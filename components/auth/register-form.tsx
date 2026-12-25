"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { AuthHeading } from "@/components/auth/auth-heading"
import { PasswordField } from "@/components/auth/password-field"
import { useSlash } from "@/components/fx/slash-transition"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { FieldGroup } from "@/components/ui/field"
import { login } from "@/lib/api/client"
import { useRegister } from "@/lib/api/queries"
import { safeNext } from "@/lib/safe-next"
import { emailSchema, nameSchema, newPasswordSchema } from "@/lib/validation"

const schema = z.object({
  workspaceName: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
})
type Values = z.infer<typeof schema>

export function RegisterForm() {
  const router = useRouter()
  const client = useQueryClient()
  const slash = useSlash()
  const next = safeNext(useSearchParams().get("next"))
  const register = useRegister()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { workspaceName: "", email: "", password: "" },
  })
  const { errors } = form.formState

  const mutation = useMutation({
    meta: { showsOwnError: true },
    mutationFn: async (values: Values) => {
      const { emailSent } = await register.mutateAsync(values)
      const { email, password } = values
      // The account exists now, so a failed login must not look like a
      // failed registration.
      const loggedIn = await login({ email, password }).then(
        () => true,
        () => false
      )
      return { emailSent, loggedIn, email }
    },
    onSuccess: async ({ emailSent, loggedIn, email }) => {
      if (emailSent) {
        toast.success("Account created", {
          description: `We sent a confirmation token to ${email}.`,
        })
      } else {
        toast.warning("Account created, but the confirmation email failed", {
          description: "You can ask for another one on your account page.",
        })
      }
      client.clear()
      await slash()
      router.replace(
        loggedIn ? next : `/login?next=${encodeURIComponent(next)}`
      )
    },
  })

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
    >
      <AuthHeading title="Create your account">
        Already have one?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className="font-medium text-link hover:underline"
        >
          Log in
        </Link>
      </AuthHeading>
      <FieldGroup>
        <TextField
          label="Workspace name"
          hint="Usually your team or company. You can change it later."
          placeholder="Shop Team"
          autoComplete="organization"
          autoFocus
          className="h-10"
          error={errors.workspaceName?.message}
          {...form.register("workspaceName")}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          className="h-10"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <PasswordField
          autoComplete="new-password"
          hint="At least 12 characters"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <FormError error={mutation.error} />
        <SubmitButton
          pending={mutation.isPending || mutation.isSuccess}
          className="h-10"
        >
          Create account
        </SubmitButton>
      </FieldGroup>
    </form>
  )
}
