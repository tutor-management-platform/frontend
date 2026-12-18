import { useSearch } from '@tanstack/react-router'
import { RegisterForm } from '@/features/auth'
import { AuthLayout } from '@/widgets/auth-layout'

export function RegisterPage() {
  const { email, role } = useSearch({ from: '/register' })
  return (
    <AuthLayout
      brandPosition="left"
      quote="Everything you need to run tutoring — from first lesson to steady schedule."
      subtitle="Tutor management, simplified."
    >
      <RegisterForm className="w-full max-w-md" email={email} role={role} />
    </AuthLayout>
  )
}
