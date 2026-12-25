import type { Metadata } from "next"

import { Overview } from "@/components/apis/overview"

export const metadata: Metadata = { title: "Overview" }

export default function OverviewPage() {
  return <Overview />
}
