"use client"

import * as React from "react"
import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { MotionConfig } from "motion/react"
import { toast } from "sonner"

import { SlashProvider } from "@/components/fx/slash-transition"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { followOtherTabs } from "@/lib/api/client"
import { errorMessage, errorStatus } from "@/lib/api/errors"

const ONE_MINUTE = 60_000

function createQueryClient() {
  return new QueryClient({
    mutationCache: new MutationCache({
      onError: (error, _input, _context, mutation) => {
        if (!mutation.meta?.showsOwnError) {
          toast.error(errorMessage(error))
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: ONE_MINUTE,
        // Asking again only helps if the API never answered, or crashed.
        retry: (failures, error) => {
          const status = errorStatus(error)
          return failures < 2 && (status === undefined || status >= 500)
        },
      },
    },
  })
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(createQueryClient)

  React.useEffect(followOtherTabs, [])

  return (
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <TooltipProvider>
            <SlashProvider>{children}</SlashProvider>
          </TooltipProvider>
          <Toaster position="bottom-right" />
        </MotionConfig>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
