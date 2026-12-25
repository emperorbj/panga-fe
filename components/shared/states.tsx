"use client"

import { RotateCwIcon, SearchXIcon, UnplugIcon } from "lucide-react"
import { motion } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { errorMessage, errorStatus } from "@/lib/api/errors"
import { cn } from "@/lib/utils"

/** Five cuts with an icon behind them, for screens with nothing to show. */
function StateArt({ icon: Icon }: { icon: React.ElementType }) {
  return (
    <div className="relative mb-2 flex h-14 items-center justify-center gap-1.5">
      {[0.35, 0.6, 1, 0.6, 0.35].map((height, index) => (
        <motion.span
          key={index}
          className={cn(
            "w-2.5 rounded-[2px]",
            index === 2 ? "bg-primary" : "bg-foreground/12"
          )}
          style={{ height: `${height * 100}%`, skewX: -18 }}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: index * 0.05, duration: 0.4 }}
        />
      ))}
      <span className="absolute -right-7 -bottom-1 flex size-7 items-center justify-center rounded-full border bg-background">
        <Icon className="size-3.5 text-muted-foreground" />
      </span>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  children,
  className,
}: {
  icon: React.ElementType
  title: string
  description: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <Empty className={cn("py-16", className)}>
      <EmptyHeader>
        <StateArt icon={icon} />
        <EmptyTitle className="text-lg">{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  )
}

export function ErrorState({
  error,
  onRetry,
  what,
  className,
}: {
  error: unknown
  onRetry: () => unknown
  /** What could not be loaded, such as "the findings". */
  what: string
  className?: string
}) {
  const status = errorStatus(error)
  if (status === 404 || status === 400) {
    return (
      <EmptyState
        icon={SearchXIcon}
        title="Not found"
        description="It may have been deleted, or you may no longer have access."
        className={className}
      />
    )
  }
  return (
    <div role="alert">
      <EmptyState
        icon={UnplugIcon}
        title={`Could not load ${what}`}
        description={errorMessage(error)}
        className={className}
      >
        <Button variant="outline" onClick={() => onRetry()}>
          <RotateCwIcon /> Try again
        </Button>
      </EmptyState>
    </div>
  )
}
