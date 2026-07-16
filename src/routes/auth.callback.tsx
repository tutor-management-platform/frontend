import { createFileRoute } from '@tanstack/react-router'
import { AuthCallbackPage } from '@/pages/auth-callback'

export const Route = createFileRoute('/auth/callback')({
  validateSearch: (search: Record<string, unknown>): { error?: string } =>
    typeof search.error === 'string' ? { error: search.error } : {},
  component: AuthCallbackPage,
})
