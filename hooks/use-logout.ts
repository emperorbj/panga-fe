import { useMutation } from "@tanstack/react-query"

import { logout } from "@/lib/api/client"

export const useLogout = () =>
  useMutation({
    mutationFn: logout,
    // A full page load, so nothing of this user stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    onSuccess: () => window.location.assign("/login"),
  })
