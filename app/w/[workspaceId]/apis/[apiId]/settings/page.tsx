import type { Metadata } from "next"

import { ApiSettings } from "@/components/apis/api-settings"

export const metadata: Metadata = { title: "API settings" }

export default function Page() {
  return <ApiSettings />
}
