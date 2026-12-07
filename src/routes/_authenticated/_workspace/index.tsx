import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueryOptions } from '@/entities/user'
import { OverviewPage } from '@/pages/overview'

// The overview is the tutor's dashboard; a student starts at their homework.
export const Route = createFileRoute('/_authenticated/_workspace/')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(sessionQueryOptions())
    if (user.role === 'STUDENT') throw redirect({ to: '/homeworks', search: { page: 0 } })
  },
  component: OverviewPage,
})
