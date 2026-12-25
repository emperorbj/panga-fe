import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Logo } from "@/components/brand/logo"
import { BladeField } from "@/components/fx/blade-field"
import { Rise, RiseWords } from "@/components/fx/rise"
import { Sliced } from "@/components/fx/sliced"
import { Careful } from "@/components/landing/careful"
import { Checks } from "@/components/landing/checks"
import { HeroScan } from "@/components/landing/hero-scan"
import { Story } from "@/components/landing/story"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const wide = "mx-auto w-full max-w-6xl px-5 sm:px-8"
const bigButton = "group h-12 px-6 text-base"

const Arrow = () => (
  <ArrowRightIcon className="transition-transform group-hover:translate-x-1" />
)

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      {/* Always dark, so the light in it shows. */}
      <div className="dark relative isolate overflow-hidden bg-[oklch(0.13_0.025_264)] text-foreground">
        <BladeField look="rays" className="-z-10" />
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-linear-to-t from-[oklch(0.13_0.025_264)] to-transparent"
        />
        <header className="mx-auto flex h-16 w-full max-w-[84rem] items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link
              href="/login"
              className={buttonVariants({ variant: "ghost", size: "lg" })}
            >
              Log in
            </Link>
            <Link href="/register" className={buttonVariants({ size: "lg" })}>
              Create account
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid w-full max-w-[84rem] items-center gap-10 px-5 pt-10 pb-16 sm:px-8 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pt-4">
          <div>
            <h1 className="text-[3.25rem] leading-[0.98] font-semibold tracking-[-0.035em] sm:text-7xl xl:text-[5.5rem]">
              <RiseWords text="Cut the" /> <Sliced>holes</Sliced>{" "}
              <RiseWords text="out of your API" />
            </h1>
            <Rise delay={0.35}>
              <p className="mt-7 max-w-md text-lg text-muted-foreground">
                Panga checks your API for 16 common security mistakes, tells you
                how to fix each one, and keeps checking after you ship.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className={cn(buttonVariants(), bigButton)}
                >
                  Scan your API <Arrow />
                </Link>
                <a
                  href="#checks"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    bigButton
                  )}
                >
                  See what it checks
                </a>
              </div>
            </Rise>
          </div>
          <HeroScan />
        </section>
      </div>

      <main>
        <Story />

        <section id="checks" className={cn(wide, "scroll-mt-4 py-28")}>
          <Rise>
            <h2 className="max-w-2xl text-4xl font-semibold sm:text-6xl">
              16 ways an API gives itself away
            </h2>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              Every check maps to the OWASP API Security Top 10. Panga finds
              common mistakes, not every mistake.
            </p>
          </Rise>
          <Checks />
        </section>

        <section className="border-t bg-sidebar">
          <div className={cn(wide, "py-28")}>
            <Rise>
              <h2 className="max-w-2xl text-4xl font-semibold sm:text-6xl">
                Sharp, but careful
              </h2>
            </Rise>
            <Careful />
            <p className="mt-8 text-muted-foreground">
              Also included: reports as JSON, CSV or HTML, roles for your team,
              two-factor login and an activity log.
            </p>
          </div>
        </section>

        <section className="relative isolate overflow-hidden bg-[oklch(0.45_0.25_264)] text-white">
          <BladeField className="-z-10" />
          <div className={cn(wide, "pt-28 pb-80 text-center sm:pt-36")}>
            <h2 className="text-5xl leading-none font-semibold tracking-[-0.03em] sm:text-7xl lg:text-8xl">
              What will it <Sliced>find</Sliced> in yours?
            </h2>
            <Link
              href="/register"
              className={cn(
                buttonVariants(),
                bigButton,
                "mt-10 bg-white text-[oklch(0.4_0.23_264)] hover:bg-white/90"
              )}
            >
              Scan your API <Arrow />
            </Link>
          </div>
        </section>
      </main>

      <footer
        className={cn(
          wide,
          "flex flex-wrap items-center justify-between gap-4 py-10 text-sm text-muted-foreground"
        )}
      >
        <Logo className="text-foreground" />
        <p>Only scan APIs that you own or have permission to test.</p>
      </footer>
    </div>
  )
}
