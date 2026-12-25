import type { Metadata } from "next"

import { EndpointsView } from "@/components/apis/endpoints-view"

export const metadata: Metadata = { title: "Endpoints" }

export default function Page() {
  return <EndpointsView />
}
