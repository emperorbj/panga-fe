import { ApiShell } from "@/components/apis/api-shell"

export default function ApiLayout({ children }: { children: React.ReactNode }) {
  return <ApiShell>{children}</ApiShell>
}
