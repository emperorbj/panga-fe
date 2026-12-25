"use client"

import { Button } from "@/components/ui/button"
import { useLogout } from "@/hooks/use-logout"

export function LogoutButton() {
  const logout = useLogout()
  return (
    <Button
      variant="ghost"
      disabled={logout.isPending}
      onClick={() => logout.mutate()}
    >
      Log out
    </Button>
  )
}
