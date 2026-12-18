import { Link, Outlet } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeftIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/entities/user'
import { cn } from '@/shared/lib/utils'
import { settingsGroupsFor } from '../model/sections'

// Critically damped (DESIGN.md §1.7), like the sidebar's active pill.
const indicatorSpring = { type: 'spring', visualDuration: 0.3, bounce: 0 } as const

// One list of section links: a scrollable pill row on narrow screens, a
// grouped column beside the section from md up. Group labels only show in the
// column, where there is room for them. The back link goes to `/`, which sends
// a student on to their homework.
export function SettingsLayout() {
  const { t } = useTranslation()
  const { data: user } = useSession()
  const reducedMotion = useReducedMotion() ?? false
  const groups = settingsGroupsFor(user?.role)

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
      <Link
        to="/"
        className="-ml-2 inline-flex h-9 w-fit items-center gap-1.5 rounded-md px-2 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]"
      >
        <ArrowLeftIcon className="size-4" />
        {t('settings.nav.back')}
      </Link>

      <div className="flex flex-1 flex-col gap-6 md:flex-row md:gap-10">
        <nav
          aria-label={t('settings.nav.label')}
          className="-mx-4 overflow-x-auto px-4 md:sticky md:top-20 md:mx-0 md:w-52 md:shrink-0 md:self-start md:overflow-visible md:px-0"
        >
          <div className="flex w-max gap-1 md:w-auto md:flex-col md:gap-5">
            {groups.map((group) => (
              <div key={group.key} className="flex gap-1 md:flex-col md:gap-0.5">
                <p
                  id={`settings-group-${group.key}`}
                  className="hidden px-3 pb-1 text-xs font-medium text-muted-foreground md:block"
                >
                  {t(`settings.nav.groups.${group.key}`)}
                </p>
                <ul aria-labelledby={`settings-group-${group.key}`} className="flex gap-1 md:flex-col md:gap-0.5">
                  {group.sections.map(({ key, to, icon: Icon }) => (
                    <li key={key}>
                      <Link
                        to={to}
                        activeProps={{ 'aria-current': 'page' }}
                        className={cn(
                          'relative flex h-11 items-center gap-2 rounded-full border px-4 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]',
                          'md:h-9 md:rounded-lg md:border-0 md:px-3',
                          'data-[status=active]:border-transparent data-[status=active]:font-medium data-[status=active]:text-primary',
                        )}
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                aria-hidden
                                layoutId="settings-nav-pill"
                                transition={reducedMotion ? { duration: 0 } : indicatorSpring}
                                className="absolute inset-0 rounded-[inherit] bg-primary/10"
                              />
                            )}
                            <Icon className="relative size-4" />
                            <span className="relative">{t(`settings.nav.${key}`)}</span>
                          </>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="min-w-0 flex-1 md:max-w-2xl">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
