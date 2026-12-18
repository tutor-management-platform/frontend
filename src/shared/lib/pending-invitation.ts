const KEY = 'lumen.pendingInvitation'

// The invitation a visitor opened before signing in or up. It lives in the
// tab's sessionStorage so the login, register and Google round trips can come
// back to it; storage may be blocked, so every access is guarded.
export const pendingInvitation = {
  remember(token: string): void {
    try {
      sessionStorage.setItem(KEY, token)
    } catch {
      return
    }
  },
  take(): string | null {
    try {
      const token = sessionStorage.getItem(KEY)
      sessionStorage.removeItem(KEY)
      return token
    } catch {
      return null
    }
  },
  forget(): void {
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      return
    }
  },
}
