import type { Metadata } from "next"

import { ApiOverview } from "@/components/apis/api-overview"

export const metadata: Metadata = { title: "API" }

export default function Page() {
  return <ApiOverview />
}
