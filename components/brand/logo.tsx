import { cn } from "@/lib/utils"

/** A blade, cut in two by a slash. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("size-6 overflow-visible", className)}
    >
      <path
        d="M10 2h11l-4.2 8H5.8z"
        fill="currentColor"
        className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/logo:translate-x-[3px]"
      />
      <g className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/logo:-translate-x-[3px]">
        <path
          d="M4.8 12h11l-5.2 10H-.4z"
          transform="translate(1.6)"
          fill="currentColor"
          opacity=".55"
        />
      </g>
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn("group/logo inline-flex items-center gap-2", className)}
    >
      <LogoMark className="size-5 text-primary dark:text-[oklch(0.66_0.2_264)]" />
      <span className="font-heading text-lg font-semibold tracking-tight">
        panga
      </span>
    </span>
  )
}
