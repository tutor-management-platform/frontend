import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { BookOpen, CalendarDays, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LumenWordmark } from '@/shared/assets'
import { cn } from '@/shared/lib/utils'
import { useEntranceVariants } from '@/shared/lib'

const HIGHLIGHTS = [
  { id: 'lessons', label: 'Lessons', icon: BookOpen },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'schedule', label: 'Schedule', icon: CalendarDays },
] as const

interface AuthLayoutProps {
  children: ReactNode
  brandPosition: 'left' | 'right'
  quote: string
  subtitle: string
}

function BrandLogo() {
  const { t } = useTranslation()

  return (
    <Link to="/" className="flex h-8 items-center text-foreground">
      <LumenWordmark role="img" aria-label={t('common.appName')} className="h-6" />
    </Link>
  )
}

function BrandPanel({
  quote,
  subtitle,
  className,
}: Pick<AuthLayoutProps, 'quote' | 'subtitle'> & { className?: string }) {
  const { container, item } = useEntranceVariants()

  return (
    <div className={cn('relative hidden border-border bg-muted/60 lg:block', className)}>
      <motion.div
        className="flex h-full flex-col justify-between p-10"
        variants={container}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={item}>
          <BrandLogo />
        </motion.div>

        <div className="space-y-6">
          <motion.p
            variants={item}
            className="text-xs font-medium tracking-widest text-muted-foreground uppercase"
          >
            {subtitle}
          </motion.p>
          <motion.blockquote
            variants={item}
            className="max-w-md text-3xl font-medium tracking-tight text-balance text-foreground"
          >
            {quote}
          </motion.blockquote>
          <motion.ul variants={item} className="flex flex-wrap gap-2">
            {HIGHLIGHTS.map(({ id, label, icon: Icon }) => (
              <li
                key={id}
                className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground"
              >
                <Icon className="size-3.5" />
                {label}
              </li>
            ))}
          </motion.ul>
        </div>
      </motion.div>
    </div>
  )
}

export function AuthLayout({ children, brandPosition, quote, subtitle }: AuthLayoutProps) {
  const { item } = useEntranceVariants()
  const brand = (
    <BrandPanel
      quote={quote}
      subtitle={subtitle}
      className={brandPosition === 'left' ? 'border-r' : 'border-l'}
    />
  )

  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-2">
      {brandPosition === 'left' && brand}

      <div className="flex flex-col gap-4 p-6 md:p-10">
        <motion.div
          className="flex justify-center lg:hidden"
          variants={item}
          initial="hidden"
          animate="visible"
        >
          <BrandLogo />
        </motion.div>

        <div className="flex flex-1 items-center justify-center">{children}</div>
      </div>

      {brandPosition === 'right' && brand}
    </div>
  )
}
