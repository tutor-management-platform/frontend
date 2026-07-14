import type { CSSProperties } from 'react'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { CalendarDaysIcon, GraduationCapIcon, WalletIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  AppSidebar,
  SIDEBAR_WIDTH_STORAGE_KEY,
  clampSidebarWidth,
} from '@/widgets/sidebar'
import { useEntranceVariants } from '@/shared/lib'
import {
  Badge,
  Card,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  TooltipProvider,
} from '@/shared/ui'

// Placeholder KPI row (#25) in the AirForm "small label / big number" pattern:
// white card → tinted panel → white value well (DESIGN.md §1.1, §1.3).
const STATS = [
  { key: 'students', icon: GraduationCapIcon },
  { key: 'schedule', icon: CalendarDaysIcon },
  { key: 'finances', icon: WalletIcon },
] as const

function storedSidebarStyle(): CSSProperties | undefined {
  try {
    const stored = Number.parseInt(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY) ?? '', 10)
    if (!Number.isFinite(stored)) return undefined
    return { '--sidebar-width': `${clampSidebarWidth(stored)}px` } as CSSProperties
  } catch {
    return undefined
  }
}

export function WorkspacePage() {
  const { t, i18n } = useTranslation()
  const { container, item } = useEntranceVariants()
  const [sidebarStyle] = useState(storedSidebarStyle)
  const today = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

  return (
    <TooltipProvider>
      <SidebarProvider style={sidebarStyle}>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 md:px-6">
            <SidebarTrigger className="-ml-1 text-muted-foreground" />
            <span className="text-sm font-medium">{t('workspace.sidebar.nav.overview')}</span>
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">{today}</span>
          </header>

          <motion.div
            variants={container}
            initial="hidden"
            animate="visible"
            className="flex flex-1 flex-col gap-6 p-4 md:p-6"
          >
            <motion.div variants={item} className="flex flex-col gap-1">
              <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
                {t('workspace.welcome.title')}
              </h1>
              <p className="max-w-prose text-sm text-muted-foreground">
                {t('workspace.welcome.description')}
              </p>
            </motion.div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
              {STATS.map(({ key, icon: Icon }) => (
                <motion.div key={key} variants={item}>
                  <Card className="rounded-2xl p-2">
                    <div className="rounded-xl bg-muted/60 p-1.5">
                      <div className="flex items-center justify-between px-2.5 py-1.5">
                        <span className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
                          {t(`workspace.sidebar.nav.${key}`)}
                        </span>
                        <Icon aria-hidden className="size-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex items-end justify-between gap-2 rounded-lg bg-card px-3 py-3 shadow-xs">
                        <span className="text-2xl leading-none font-semibold tracking-tight text-muted-foreground/50 tabular-nums">
                          —
                        </span>
                        <Badge className="rounded-full border-transparent bg-primary/10 text-primary">
                          {t('workspace.welcome.coming')}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
