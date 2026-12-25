const KEY = "panga-last-workspace"

export const getLastWorkspace = () => localStorage.getItem(KEY)
export const saveLastWorkspace = (id: string) => localStorage.setItem(KEY, id)
