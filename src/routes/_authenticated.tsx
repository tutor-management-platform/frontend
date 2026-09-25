import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueryOptions } from '@/entities/user'

// Layout route guard: resolve the session before rendering any child route;
// unauthenticated users (401 → query error) are sent to /login.
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData(sessionQueryOptions())
    } catch {
      throw redirect({ to: '/login' })
    }
  },
  component: Outlet,
})

