"use client"

import * as React from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function CopyButton({
  text,
  label = "Copy",
  children,
  ...props
}: { text: string; label?: string } & React.ComponentProps<typeof Button>) {
  const [copied, setCopied] = React.useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Your browser blocked copying. Select the text instead.")
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={children ? "default" : "icon-sm"}
      aria-label={children ? undefined : label}
      onClick={copy}
      {...props}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={copied ? "yes" : "no"}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.12 }}
        >
          {copied ? <CheckIcon className="text-good-ink" /> : <CopyIcon />}
        </motion.span>
      </AnimatePresence>
      {children}
    </Button>
  )
}

export function CodeLine({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-muted/50 py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[13px] whitespace-nowrap">
        {children}
      </code>
      <CopyButton text={children} variant="ghost" />
    </div>
  )
}
