import {
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { api } from "./client"
import type {
  Api,
  AuditPage,
  CreatedInvitation,
  CredentialType,
  Endpoint,
  EndpointChanges,
  Environment,
  Invitation,
  Me,
  MyWorkspace,
  Role,
  Scan,
  ScanDetails,
  ScanSchedule,
  Score,
  TrackedFinding,
  UserFindingStatus,
  Verification,
  WorkspaceDetails,
} from "./types"

const POLL_EVERY = 4000

const get = async <T>(url: string, signal?: AbortSignal) =>
  (await api.get<T>(url, { signal })).data

export const isActive = (scan?: Pick<Scan, "status">) =>
  scan?.status === "QUEUED" || scan?.status === "RUNNING"

const workspaceUrl = (workspaceId: string) => `/workspaces/${workspaceId}`
const apiUrl = (workspaceId: string, apiId: string) =>
  `/workspaces/${workspaceId}/apis/${apiId}`

// The keys nest, so clearing ["api", id] clears everything about that API.
export const keys = {
  me: ["me"] as const,
  workspace: (id: string) => ["workspace", id] as const,
  invitations: (id: string) => ["workspace", id, "invitations"] as const,
  audit: (id: string) => ["workspace", id, "audit"] as const,
  apis: (id: string) => ["workspace", id, "apis"] as const,
  api: (id: string) => ["api", id] as const,
}

/* Reading */

export const useMe = () =>
  useQuery({
    queryKey: keys.me,
    queryFn: ({ signal }) => get<Me>("/me", signal),
  })

export const useWorkspaceDetails = (id: string) =>
  useQuery({
    queryKey: [...keys.workspace(id), "details"],
    queryFn: ({ signal }) => get<WorkspaceDetails>(workspaceUrl(id), signal),
  })

export const useInvitations = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: keys.invitations(id),
    queryFn: ({ signal }) =>
      get<Invitation[]>(`${workspaceUrl(id)}/invitations`, signal),
    enabled,
  })

export const useAuditLog = (id: string, enabled: boolean) =>
  useInfiniteQuery({
    queryKey: keys.audit(id),
    queryFn: async ({ pageParam, signal }) =>
      (
        await api.get<AuditPage>(`${workspaceUrl(id)}/audit-logs`, {
          params: { cursor: pageParam },
          signal,
        })
      ).data,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled,
  })

export const useApis = (workspaceId: string) =>
  useQuery({
    queryKey: keys.apis(workspaceId),
    queryFn: ({ signal }) =>
      get<Api[]>(`${workspaceUrl(workspaceId)}/apis`, signal),
  })

export const useApi = (workspaceId: string, apiId: string) =>
  useQuery({
    queryKey: [...keys.api(apiId), "details"],
    queryFn: ({ signal }) => get<Api>(apiUrl(workspaceId, apiId), signal),
  })

export const scoreQuery = (workspaceId: string, apiId: string) =>
  queryOptions({
    queryKey: [...keys.api(apiId), "score"],
    queryFn: ({ signal }) =>
      get<Score>(`${apiUrl(workspaceId, apiId)}/score`, signal),
  })

export const findingsQuery = (workspaceId: string, apiId: string) =>
  queryOptions({
    queryKey: [...keys.api(apiId), "findings"],
    queryFn: ({ signal }) =>
      get<TrackedFinding[]>(`${apiUrl(workspaceId, apiId)}/findings`, signal),
  })

export const useVerification = (workspaceId: string, apiId: string) =>
  useQuery({
    queryKey: [...keys.api(apiId), "verification"],
    queryFn: ({ signal }) =>
      get<Verification>(`${apiUrl(workspaceId, apiId)}/verification`, signal),
  })

export const useEndpoints = (workspaceId: string, apiId: string) =>
  useQuery({
    queryKey: [...keys.api(apiId), "endpoints"],
    queryFn: ({ signal }) =>
      get<Endpoint[]>(`${apiUrl(workspaceId, apiId)}/endpoints`, signal),
  })

/** Newest first. Keeps itself up to date while a scan is running. */
export const useScans = (workspaceId: string, apiId: string) =>
  useQuery({
    queryKey: [...keys.api(apiId), "scans"],
    queryFn: ({ signal }) =>
      get<Scan[]>(`${apiUrl(workspaceId, apiId)}/scans`, signal),
    refetchInterval: ({ state }) =>
      isActive(state.data?.[0]) ? POLL_EVERY : false,
  })

export const useScan = (workspaceId: string, apiId: string, scanId: string) =>
  useQuery({
    queryKey: [...keys.api(apiId), "scan", scanId],
    queryFn: ({ signal }) =>
      get<ScanDetails>(`${apiUrl(workspaceId, apiId)}/scans/${scanId}`, signal),
    refetchInterval: ({ state }) => (isActive(state.data) ? POLL_EVERY : false),
  })

/* Changing. Errors become a toast, unless the form shows them itself. */

const showsOwnError = { meta: { showsOwnError: true } }

export const useRegister = () =>
  useMutation({
    ...showsOwnError,
    mutationFn: async (body: {
      email: string
      password: string
      workspaceName: string
    }) =>
      (
        await api.post<{ emailSent: boolean }>("/auth/register", body, {
          isPublic: true,
        })
      ).data,
  })

export const useConfirmEmail = () => {
  const client = useQueryClient()
  return useMutation({
    ...showsOwnError,
    mutationFn: (token: string) =>
      api.post(
        "/auth/email-confirmation/confirm",
        { token },
        { isPublic: true }
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.me }),
  })
}

export const useResendConfirmation = () =>
  useMutation({
    mutationFn: async () =>
      (
        await api.post<{ emailSent: boolean }>(
          "/auth/email-confirmation/resend"
        )
      ).data,
  })

export const useEnrollTwoFactor = () =>
  useMutation({
    ...showsOwnError,
    mutationFn: async (password: string) =>
      (
        await api.post<{ secret: string; uri: string }>("/auth/2fa/enroll", {
          password,
        })
      ).data,
  })

export const useConfirmTwoFactor = () =>
  useMutation({
    ...showsOwnError,
    mutationFn: async (code: string) =>
      (
        await api.post<{ recoveryCodes: string[] }>("/auth/2fa/confirm", {
          code,
        })
      ).data,
  })

export const useDisableTwoFactor = () => {
  const client = useQueryClient()
  return useMutation({
    ...showsOwnError,
    mutationFn: (code: string) => api.post("/auth/2fa/disable", { code }),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.me }),
  })
}

export const useAcceptInvitation = () => {
  const client = useQueryClient()
  return useMutation({
    ...showsOwnError,
    mutationFn: async (token: string) =>
      (await api.post<MyWorkspace>("/invitations/accept", { token })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.me }),
  })
}

export const useCreateWorkspace = () => {
  const client = useQueryClient()
  return useMutation({
    ...showsOwnError,
    mutationFn: async (name: string) =>
      (await api.post<{ id: string; name: string }>("/workspaces", { name }))
        .data,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.me }),
  })
}

/** For changes to a workspace. Refreshes everything that shows it. */
function useWorkspaceMutation<Input, Output>(
  workspaceId: string,
  mutationFn: (input: Input) => Promise<Output>,
  options: { meta?: Record<string, unknown> } = {}
) {
  const client = useQueryClient()
  return useMutation({
    ...options,
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.me }),
        client.invalidateQueries({ queryKey: keys.workspace(workspaceId) }),
      ]),
  })
}

export const useRenameWorkspace = (id: string) =>
  useWorkspaceMutation(
    id,
    (name: string) => api.patch(workspaceUrl(id), { name }),
    showsOwnError
  )

export const useLeaveWorkspace = (id: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api.post(`${workspaceUrl(id)}/leave`),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.me }),
  })
}

export const useChangeRole = (id: string) =>
  useWorkspaceMutation(id, ({ userId, role }: { userId: string; role: Role }) =>
    api.patch(`${workspaceUrl(id)}/members/${userId}`, { role })
  )

export const useRemoveMember = (id: string) =>
  useWorkspaceMutation(id, (userId: string) =>
    api.delete(`${workspaceUrl(id)}/members/${userId}`)
  )

export const useInvite = (id: string) =>
  useWorkspaceMutation(
    id,
    async (body: { role: Role; email?: string }) =>
      (
        await api.post<CreatedInvitation>(
          `${workspaceUrl(id)}/invitations`,
          body
        )
      ).data,
    showsOwnError
  )

export const useCancelInvitation = (id: string) =>
  useWorkspaceMutation(id, (invitationId: string) =>
    api.delete(`${workspaceUrl(id)}/invitations/${invitationId}`)
  )

export interface ApiInput {
  name: string
  baseUrl: string
  environment: Environment
}

export const useCreateApi = (workspaceId: string) =>
  useWorkspaceMutation(
    workspaceId,
    async (body: ApiInput) =>
      (await api.post<Api>(`${workspaceUrl(workspaceId)}/apis`, body)).data,
    showsOwnError
  )

export const useDeleteApi = (workspaceId: string, apiId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api.delete(apiUrl(workspaceId, apiId)),
    // Not the API itself: its page is still open and would ask for it again.
    onSuccess: () =>
      client.invalidateQueries({ queryKey: keys.apis(workspaceId) }),
  })
}

/** For changes to an API. Refreshes everything that shows it. */
function useApiMutation<Input, Output>(
  workspaceId: string,
  apiId: string,
  mutationFn: (input: Input) => Promise<Output>,
  options: { meta?: Record<string, unknown> } = {}
) {
  const client = useQueryClient()
  return useMutation({
    ...options,
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.api(apiId) }),
        client.invalidateQueries({ queryKey: keys.apis(workspaceId) }),
      ]),
  })
}

export const useUpdateApi = (workspaceId: string, apiId: string) =>
  useApiMutation(
    workspaceId,
    apiId,
    (body: Partial<ApiInput>) => api.patch(apiUrl(workspaceId, apiId), body),
    showsOwnError
  )

export const useSaveCredential = (workspaceId: string, apiId: string) =>
  useApiMutation(
    workspaceId,
    apiId,
    (body: { type: CredentialType; headerName?: string; secret: string }) =>
      api.put(`${apiUrl(workspaceId, apiId)}/credentials`, body),
    showsOwnError
  )

export const useRemoveCredential = (workspaceId: string, apiId: string) =>
  useApiMutation<void, unknown>(workspaceId, apiId, () =>
    api.delete(`${apiUrl(workspaceId, apiId)}/credentials`)
  )

export const useSetSchedule = (workspaceId: string, apiId: string) =>
  useApiMutation(workspaceId, apiId, (schedule: ScanSchedule) =>
    api.put(`${apiUrl(workspaceId, apiId)}/schedule`, { schedule })
  )

export const useVerifyHost = (workspaceId: string, apiId: string) => {
  const client = useQueryClient()
  return useMutation({
    ...showsOwnError,
    mutationFn: () => api.post(`${apiUrl(workspaceId, apiId)}/verify`),
    // One code covers every API on the same host.
    onSuccess: () => client.invalidateQueries({ queryKey: ["api"] }),
  })
}

export const useImportEndpoints = (workspaceId: string, apiId: string) =>
  useApiMutation(
    workspaceId,
    apiId,
    async (source: File | string) => {
      const url = `${apiUrl(workspaceId, apiId)}/openapi`
      if (typeof source === "string") {
        const body = { url: source }
        return (await api.post<EndpointChanges>(`${url}/link`, body)).data
      }
      const form = new FormData()
      form.append("file", source)
      return (await api.post<EndpointChanges>(url, form)).data
    },
    showsOwnError
  )

export const useSavePathValues = (workspaceId: string, apiId: string) =>
  useApiMutation(
    workspaceId,
    apiId,
    ({
      endpointId,
      values,
    }: {
      endpointId: string
      values: Record<string, string>
    }) =>
      api.put(
        `${apiUrl(workspaceId, apiId)}/endpoints/${endpointId}/path-values`,
        { values }
      ),
    showsOwnError
  )

export const useStartScan = (workspaceId: string, apiId: string) =>
  useApiMutation<void, Scan>(
    workspaceId,
    apiId,
    async () =>
      (await api.post<Scan>(`${apiUrl(workspaceId, apiId)}/scans`)).data
  )

export const useUpdateFinding = (workspaceId: string, apiId: string) =>
  useApiMutation(
    workspaceId,
    apiId,
    ({
      findingId,
      ...body
    }: {
      findingId: string
      status: UserFindingStatus
      reason?: string
    }) =>
      api.patch(`${apiUrl(workspaceId, apiId)}/findings/${findingId}`, body),
    showsOwnError
  )

export type ExportFormat = "json" | "csv" | "html"

export const useExportFindings = (workspaceId: string, apiId: string) =>
  useMutation({
    mutationFn: async (format: ExportFormat) => {
      const { data } = await api.get<Blob>(
        `${apiUrl(workspaceId, apiId)}/findings/export`,
        { params: { format }, responseType: "blob" }
      )
      const url = URL.createObjectURL(data)
      const link = document.createElement("a")
      link.href = url
      link.download = `findings.${format}`
      link.click()
      URL.revokeObjectURL(url)
    },
  })
