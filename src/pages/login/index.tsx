import { LoginForm } from '@/features/auth'
import { AuthLayout } from '@/widgets/auth-layout'

export function LoginPage() {
  return (
    <AuthLayout
      brandPosition="right"
      quote="Lessons, students, and schedules — one calm place to run your tutoring."
      subtitle="Tutor management, simplified."
    >
      <LoginForm className="w-full max-w-sm" />
    </AuthLayout>
  )
}
