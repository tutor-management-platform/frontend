import type { ComponentProps } from 'react'
import { Link, useMatchRoute } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { GraduationCapIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEntranceVariants } from '@/shared/lib'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/shared/ui'
import { NAV_ITEMS } from './nav'
import { SidebarResizeHandle } from './sidebar-resize-handle'
import { SidebarUser } from './sidebar-user'
import { useSession } from '@/entities/user'

// Critically damped (DESIGN.md §1.7): the pill was clicked, not thrown — no overshoot.
const indicatorSpring = { type: 'spring', visualDuration: 0.3, bounce: 0 } as const

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const { container, item } = useEntranceVariants()
  // Route-driven active state. Section items match fuzzily so nested pages
  // Route-driven active state. Section items match fuzzily so nested pages
  // (/workspaces/$id) keep their section lit; items flagged `exact` (Overview)
  // match exactly. The exact/fuzzy rule lives on the nav model (nav.ts).
  const matchRoute = useMatchRoute()
  const { data: session } = useSession()
  const isStudent = session?.role === 'STUDENT'

  return (
    <Sidebar collapsible="icon" variant="inset" {...props}>
      <SidebarHeader>
        <div className="flex items-center gap-2.5 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0">
          <div
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
          >
            <GraduationCapIcon className="size-4" />
          </div>
          <span className="truncate text-sm font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            {t('common.appName')}
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('workspace.sidebar.groupLabel')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <motion.div variants={container} initial="hidden" animate="visible">
              <SidebarMenu className="gap-1">
                {NAV_ITEMS.map(({ key, icon: Icon, to, exact }) => {
                  if (key === 'students' && isStudent) return null
                  const label = t(`workspace.sidebar.nav.${key}`)
                  const isActive = to ? Boolean(matchRoute({ to, fuzzy: !exact })) : false
                  return (
                    <SidebarMenuItem key={key}>
                      {isActive && (
                        <>
                          {/* Shared-layout highlight: slides between items instead of jumping. */}
                          <motion.span
                            aria-hidden
                            layoutId="sidebar-active-pill"
                            transition={reducedMotion ? { duration: 0 } : indicatorSpring}
                            className="absolute inset-0 rounded-md bg-primary/10"
                          />
                          <motion.span
                            aria-hidden
                            layoutId="sidebar-active-indicator"
                            transition={reducedMotion ? { duration: 0 } : indicatorSpring}
                            className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary group-data-[collapsible=icon]:hidden"
                          />
                        </>
                      )}
                      <motion.div variants={item}>
                        {to ? (
                          <SidebarMenuButton
                            isActive={isActive}
                            tooltip={label}
                            render={<Link to={to} />}
                            className="data-active:bg-transparent data-active:text-primary data-active:hover:bg-transparent data-active:hover:text-primary data-active:active:bg-transparent"
                          >
                            <Icon />
                            <span>{label}</span>
                          </SidebarMenuButton>
                        ) : (
                          <SidebarMenuButton
                            aria-disabled
                            tooltip={label}
                            // cva turns aria-disabled into pointer-events-none, which
                            // would kill the tooltip — keep it hoverable, just muted.
                            className="cursor-default text-sidebar-foreground/50 aria-disabled:pointer-events-auto aria-disabled:opacity-100 hover:bg-transparent hover:text-sidebar-foreground/50 active:bg-transparent"
                          >
                            <Icon />
                            <span>{label}</span>
                          </SidebarMenuButton>
                        )}
                      </motion.div>
                      {!to && (
                        <SidebarMenuBadge className="top-1.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                          {t('workspace.sidebar.soon')}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </motion.div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarUser />
      </SidebarFooter>
      <SidebarResizeHandle />
    </Sidebar>
  )
}
