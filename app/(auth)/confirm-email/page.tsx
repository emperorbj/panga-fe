import type { Metadata } from "next"

import { ConfirmEmail } from "@/components/auth/confirm-email"

export const metadata: Metadata = {
  title: "Confirm your email",
  robots: { index: false },
}

export default function ConfirmEmailPage() {
  return <ConfirmEmail />
}
