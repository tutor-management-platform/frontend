import type { ComponentProps } from 'react'
import { useState } from 'react'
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
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/shared/ui'
import type { NavKey } from './nav'
import { NAV_ITEMS } from './nav'
import { SidebarResizeHandle } from './sidebar-resize-handle'
import { SidebarUser } from './sidebar-user'

const indicatorSpring = { type: 'spring', stiffness: 300, damping: 30 } as const

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const { container, item } = useEntranceVariants()
  // Placeholder navigation (#25): selection is local state, no routes yet.
  const [activeKey, setActiveKey] = useState<NavKey>('overview')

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
                {NAV_ITEMS.map(({ key, icon: Icon }) => {
                  const isActive = activeKey === key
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
                        <SidebarMenuButton
                          isActive={isActive}
                          tooltip={t(`workspace.sidebar.nav.${key}`)}
                          onClick={() => setActiveKey(key)}
                          className="data-active:bg-transparent data-active:text-primary data-active:hover:bg-transparent data-active:hover:text-primary data-active:active:bg-transparent"
                        >
                          <Icon />
                          <span>{t(`workspace.sidebar.nav.${key}`)}</span>
                        </SidebarMenuButton>
                      </motion.div>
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
