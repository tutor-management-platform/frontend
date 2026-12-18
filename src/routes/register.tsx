import { createFileRoute } from '@tanstack/react-router'
import { RegisterPage } from '@/pages/register'

// An invitation links here with the invited email and the student role.
export const Route = createFileRoute('/register')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { email?: string; role?: 'TUTOR' | 'STUDENT' } => ({
    ...(typeof search.email === 'string' ? { email: search.email } : {}),
    ...(search.role === 'TUTOR' || search.role === 'STUDENT' ? { role: search.role } : {}),
  }),
  component: RegisterPage,
})
