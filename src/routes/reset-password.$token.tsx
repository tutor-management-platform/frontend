import { createFileRoute } from '@tanstack/react-router'
import { ResetPasswordPage } from '@/pages/reset-password'

// Public: the link from the password reset email.
export const Route = createFileRoute('/reset-password/$token')({
  component: ResetPasswordRoute,
})

function ResetPasswordRoute() {
  const { token } = Route.useParams()
  return <ResetPasswordPage token={token} />
}
