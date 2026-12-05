import { createFileRoute } from '@tanstack/react-router'
import { InvitationPage } from '@/pages/invitation'

// Public: the link from the invitation email, opened with or without a session.
export const Route = createFileRoute('/invitations/$token')({
  validateSearch: (search: Record<string, unknown>): { decline?: boolean } =>
    search.decline ? { decline: true } : {},
  component: InvitationRoute,
})

function InvitationRoute() {
  const { token } = Route.useParams()
  const { decline } = Route.useSearch()
  return <InvitationPage token={token} decline={decline} />
}
