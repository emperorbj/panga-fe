import Link from "next/link"

import { LogoMark } from "@/components/brand/logo"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <LogoMark className="size-10 text-link" />
      <h1 className="text-3xl font-semibold">This page does not exist</h1>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        Go to the home page
      </Link>
    </main>
  )
}
