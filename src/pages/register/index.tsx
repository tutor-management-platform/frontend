import { Link } from '@tanstack/react-router'
import { GraduationCap } from 'lucide-react'
import { RegisterForm } from '@/features/auth'

export function RegisterPage() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/60" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-primary-foreground">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <GraduationCap className="size-5" />
            Lumen
          </div>
          <blockquote className="space-y-3">
            <p className="text-2xl leading-relaxed font-medium">
              Everything you need to run tutoring — from first lesson to steady schedule.
            </p>
            <footer className="text-sm text-primary-foreground/70">
              Tutor management, simplified.
            </footer>
          </blockquote>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-end">
          <Link to="/" className="flex items-center gap-2 font-medium">
            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="size-4" />
            </span>
            Lumen
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <RegisterForm className="w-full max-w-md" />
        </div>
      </div>
    </div>
  )
}
