"use client"

import * as React from "react"
import { FileUpIcon } from "lucide-react"
import { toast } from "sonner"

import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Spinner } from "@/components/ui/spinner"
import { useApiParams } from "@/hooks/use-api-params"
import { useImportEndpoints } from "@/lib/api/queries"
import type { EndpointChanges } from "@/lib/api/types"
import { plural } from "@/lib/format"
import { cn } from "@/lib/utils"

const FIVE_MEGABYTES = 5 * 1024 * 1024

function describeChanges({ added, removed, changed }: EndpointChanges) {
  const parts = [
    added.length && `${added.length} added`,
    removed.length && `${removed.length} removed`,
    changed.length && `${plural(changed.length, "login setting")} changed`,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(", ") : "Nothing changed"
}

export function ImportEndpoints({ onDone }: { onDone?: () => void }) {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const importEndpoints = useImportEndpoints(workspaceId, apiId)
  const input = React.useRef<HTMLInputElement>(null)
  const [isOver, setIsOver] = React.useState(false)
  const [url, setUrl] = React.useState("")
  const [urlError, setUrlError] = React.useState<string>()
  const pending = importEndpoints.isPending

  if (!canEdit) {
    return (
      <p className="text-sm text-muted-foreground">
        Only owners and members can import endpoints.
      </p>
    )
  }

  function send(source: File | string) {
    importEndpoints.mutate(source, {
      onSuccess: (changes) => {
        toast.success("Endpoints imported", {
          description: describeChanges(changes),
        })
        onDone?.()
      },
    })
  }

  function sendFile(file?: File) {
    if (!file) return
    if (file.size > FIVE_MEGABYTES) {
      toast.error("This file is larger than 5 MB")
      return
    }
    send(file)
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setIsOver(true)
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setIsOver(false)
          sendFile(event.dataTransfer.files[0])
        }}
        className={cn(
          "flex w-full flex-col items-center gap-1 rounded-lg border border-dashed border-input px-6 py-9 text-center transition-colors outline-none hover:border-primary/60 hover:bg-primary/5 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
          isOver && "border-primary bg-primary/8"
        )}
      >
        {pending ? (
          <Spinner className="mb-2 size-6" />
        ) : (
          <FileUpIcon className="mb-2 size-6 text-link" />
        )}
        <span className="font-medium">
          {pending ? "Reading the endpoints" : "Drop a file, or choose one"}
        </span>
        <span className="text-sm text-muted-foreground">
          OpenAPI 3 or Swagger 2, as JSON or YAML, up to 5 MB
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,.yaml,.yml"
        className="hidden"
        aria-label="OpenAPI file"
        onChange={(event) => {
          sendFile(event.target.files?.[0])
          event.target.value = "" // so the same file can be chosen again
        }}
      />
      <form
        noValidate
        className="flex flex-col gap-3 sm:flex-row sm:items-start"
        onSubmit={(event) => {
          event.preventDefault()
          const link = url.trim()
          if (!link.startsWith("https://") || !URL.canParse(link)) {
            setUrlError("Enter an https address")
            return
          }
          setUrlError(undefined)
          send(link)
        }}
      >
        <div className="flex-1">
          <TextField
            label="Or import from a link"
            type="url"
            placeholder="https://api.shop.com/openapi.json"
            className="font-mono text-[13px]"
            hint="Must be public. We never send your saved key there."
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            error={urlError}
          />
        </div>
        <SubmitButton
          variant="outline"
          pending={false}
          disabled={pending || !url.trim()}
          className="sm:mt-6"
        >
          Import link
        </SubmitButton>
      </form>
      <FormError error={importEndpoints.error} />
    </div>
  )
}
