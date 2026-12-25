import { BladeField } from "@/components/fx/blade-field"
import { Sliced } from "@/components/fx/sliced"

/** A field of blades that follows the pointer. */
export function AuthArt() {
  return (
    <aside className="relative isolate hidden overflow-hidden bg-[oklch(0.45_0.25_264)] text-white lg:block">
      <BladeField className="-z-10" />
      <div className="p-12 xl:p-16">
        <p className="max-w-xl font-heading text-5xl leading-[1.02] font-semibold tracking-tight xl:text-6xl">
          Find the <Sliced>open door</Sliced> before someone else does.
        </p>
        <p className="mt-6 max-w-sm text-base text-white/85">
          Panga checks your API for 16 common security mistakes with slow, plain
          GET requests. It never tries to break anything.
        </p>
      </div>
    </aside>
  )
}
