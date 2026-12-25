"use client"

import * as React from "react"
import {
  FileUpIcon,
  LockIcon,
  LockOpenIcon,
  RouteIcon,
  SearchIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ImportEndpoints } from "@/components/apis/import-endpoints"
import { FormError, SubmitButton, TextField } from "@/components/shared/form"
import { Endpoint as EndpointName } from "@/components/shared/marks"
import { Panel } from "@/components/shared/page"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { useWorkspace } from "@/components/shell/workspace-context"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useApiParams } from "@/hooks/use-api-params"
import { useEndpoints, useSavePathValues } from "@/lib/api/queries"
import type { Endpoint } from "@/lib/api/types"
import { plural } from "@/lib/format"

const PAGE_SIZE = 100

const namesIn = (path: string) => [
  ...new Set([...path.matchAll(/\{([^{}]+)\}/g)].map(([, name]) => name)),
]

/** An endpoint that every scan skips until someone fills in its path. */
const needsValues = ({ method, path, pathValues }: Endpoint) =>
  method === "GET" && !pathValues && namesIn(path).length > 0

export function EndpointsView() {
  const { workspaceId, apiId } = useApiParams()
  const { canEdit } = useWorkspace()
  const endpoints = useEndpoints(workspaceId, apiId)
  const [search, setSearch] = React.useState("")
  const [limit, setLimit] = React.useState(PAGE_SIZE)
  const [importing, setImporting] = React.useState(false)
  const [editing, setEditing] = React.useState<Endpoint | null>(null)

  if (endpoints.isPending) {
    return (
      <div role="status" aria-label="Loading endpoints" className="space-y-4">
        <div className="flex justify-between">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-8 w-28" />
        </div>
        <div className="divide-y rounded-xl border bg-card">
          {[60, 45, 70, 50, 65, 40].map((width, index) => (
            <div key={index} className="flex items-center gap-6 px-5 py-3.5">
              <Skeleton className="h-4 w-10" />
              <div className="flex-1">
                <Skeleton className="h-4" style={{ width: `${width}%` }} />
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (!endpoints.data) {
    return (
      <ErrorState
        error={endpoints.error}
        onRetry={endpoints.refetch}
        what="the endpoints"
      />
    )
  }

  const importDialog = (
    <Dialog open={importing} onOpenChange={setImporting}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import endpoints</DialogTitle>
          <DialogDescription>
            The list will match the new file. Endpoints that are not in it are
            removed.
          </DialogDescription>
        </DialogHeader>
        <ImportEndpoints onDone={() => setImporting(false)} />
      </DialogContent>
    </Dialog>
  )

  if (endpoints.data.length === 0) {
    return (
      <>
        <EmptyState
          icon={RouteIcon}
          title="No endpoints yet"
          description="Import an OpenAPI file, so panga knows what to scan and which endpoints should need a login."
        >
          {canEdit && (
            <Button onClick={() => setImporting(true)}>
              <FileUpIcon /> Import a file
            </Button>
          )}
        </EmptyState>
        {importDialog}
      </>
    )
  }

  const term = search.trim().toLowerCase()
  const matches = endpoints.data.filter(({ method, path }) =>
    `${method} ${path}`.toLowerCase().includes(term)
  )
  const waiting = endpoints.data.filter(needsValues).length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <InputGroup className="w-full sm:w-72">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search endpoints"
            placeholder="Search endpoints"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
        {canEdit && (
          <Button variant="outline" onClick={() => setImporting(true)}>
            <FileUpIcon /> Import a file
          </Button>
        )}
      </div>
      {waiting > 0 && (
        <p className="text-sm text-muted-foreground">
          {plural(waiting, "GET endpoint is", "GET endpoints are")} skipped
          until you give an example for the part in {"{ }"}.
        </p>
      )}
      <Panel flush>
        {matches.length === 0 ? (
          <EmptyState
            icon={SearchIcon}
            title="No endpoint matches"
            description={`Nothing here contains “${search.trim()}”.`}
          >
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear search
            </Button>
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Endpoint</TableHead>
                <TableHead>Login</TableHead>
                <TableHead className="pr-5">In a scan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.slice(0, limit).map((endpoint) => (
                <TableRow key={endpoint.id}>
                  <TableCell className="max-w-md py-3 pl-5 whitespace-normal">
                    <EndpointName {...endpoint} />
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 text-sm">
                      {endpoint.requiresAuth ? (
                        <LockIcon className="size-3.5" />
                      ) : (
                        <LockOpenIcon className="size-3.5 text-muted-foreground" />
                      )}
                      {endpoint.requiresAuth ? "Needed" : "Open"}
                    </span>
                  </TableCell>
                  <TableCell className="pr-5">
                    <ScanCell
                      endpoint={endpoint}
                      onEdit={canEdit ? () => setEditing(endpoint) : undefined}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
      {matches.length > limit && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
            Show more ({matches.length - limit} left)
          </Button>
        </div>
      )}
      {importDialog}
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent>
          {editing && (
            <PathValuesForm
              key={editing.id}
              endpoint={editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ScanCell({
  endpoint,
  onEdit,
}: {
  endpoint: Endpoint
  onEdit?: () => void
}) {
  if (endpoint.method !== "GET") {
    return <span className="text-muted-foreground">Skipped, not GET</span>
  }
  if (namesIn(endpoint.path).length === 0) {
    return "Checked"
  }
  const values = endpoint.pathValues
  const text = values
    ? Object.entries(values)
        .map(([name, value]) => `${name} = ${value}`)
        .join(", ")
    : "Skipped"
  return (
    <span className="flex items-center gap-3">
      <span
        className={
          values
            ? "max-w-48 truncate font-mono text-[13px]"
            : "text-muted-foreground"
        }
      >
        {text}
      </span>
      {onEdit && (
        <Button size="xs" variant="outline" onClick={onEdit}>
          {values ? "Edit" : "Add values"}
        </Button>
      )}
    </span>
  )
}

function PathValuesForm({
  endpoint,
  onDone,
}: {
  endpoint: Endpoint
  onDone: () => void
}) {
  const { workspaceId, apiId } = useApiParams()
  const save = useSavePathValues(workspaceId, apiId)
  const names = namesIn(endpoint.path)
  const [values, setValues] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      names.map((name) => [name, endpoint.pathValues?.[name] ?? ""])
    )
  )

  const send = (next: Record<string, string>, message: string) =>
    save.mutate(
      { endpointId: endpoint.id, values: next },
      {
        onSuccess: () => {
          toast.success(message)
          onDone()
        },
      }
    )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        send(values, "Path values saved")
      }}
    >
      <DialogHeader className="mb-5">
        <DialogTitle>Path values</DialogTitle>
        <DialogDescription>
          Use the id of test data, not of a real customer.
        </DialogDescription>
        <EndpointName {...endpoint} className="pt-1" />
      </DialogHeader>
      <FieldGroup>
        {names.map((name, index) => (
          <TextField
            key={name}
            label={<span className="font-mono">{name}</span>}
            autoFocus={index === 0}
            required
            maxLength={100}
            className="font-mono text-[13px]"
            value={values[name]}
            onChange={(event) =>
              setValues({ ...values, [name]: event.target.value })
            }
          />
        ))}
        <FormError error={save.error} />
        <div className="flex gap-2">
          <SubmitButton pending={save.isPending}>Save values</SubmitButton>
          {endpoint.pathValues && (
            <Button
              variant="ghost"
              disabled={save.isPending}
              onClick={() => send({}, "Path values removed")}
            >
              Remove
            </Button>
          )}
        </div>
      </FieldGroup>
    </form>
  )
}
