import { useParams } from "next/navigation"

/** The ids in the address of an API's page. */
export const useApiParams = () =>
  useParams<{ workspaceId: string; apiId: string }>()
