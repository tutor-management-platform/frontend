import type { CSSProperties } from 'react'
import { useState } from 'react'
import { Outlet, useMatchRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  AppSidebar,
  NAV_ITEMS,
  SIDEBAR_WIDTH_STORAGE_KEY,
  clampSidebarWidth,
} from '@/widgets/sidebar'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  TooltipProvider,
} from '@/shared/ui'

// Імпортуємо наші нові кнопки
import { ThemeToggle } from '@/shared/ui/theme-toggle'
import { LanguageToggle } from '@/shared/ui/language-toggle'

function storedSidebarStyle(): CSSProperties | undefined {
  try {
    const stored = Number.parseInt(localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY) ?? '', 10)
    if (!Number.isFinite(stored)) return undefined
    return { '--sidebar-width': `${clampSidebarWidth(stored)}px` } as CSSProperties
  } catch {
    return undefined
  }
}

// Workspace shell: sidebar + header chrome; section pages render into <Outlet/>.
export function WorkspacePage() {
  const { t, i18n } = useTranslation()
  const [sidebarStyle] = useState(storedSidebarStyle)
  const matchRoute = useMatchRoute()
  // Fuzzy for sections so nested pages (/workspaces/$id) title correctly; the
  // exact/fuzzy rule lives on the nav model (nav.ts).
  const activeItem = NAV_ITEMS.find(({ to, exact }) => to && matchRoute({ to, fuzzy: !exact }))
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
          {/* Translucent chrome (DESIGN.md §1.7): content scrolls underneath;
              solid fallback via prefers-reduced-transparency in global.css. */}
          <header
            data-chrome="translucent"
            className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 rounded-t-xl bg-background/70 px-4 backdrop-blur-lg md:top-2 md:px-6"
          >
            <SidebarTrigger className="-ml-1 text-muted-foreground" />
            <span className="text-sm font-medium">
              {/* Додали as any, щоб TS не сварився на динамічний рядок зі скріншота */}
              {t(`workspace.sidebar.nav.${activeItem?.key ?? 'overview'}` as any)}
            </span>
            
            {/* Групуємо дату та кнопки справа */}
            <div className="ml-auto flex items-center gap-4">
              <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline-block">
                {today}
              </span>
              <div className="flex items-center gap-1">
                <LanguageToggle />
                <ThemeToggle />
              </div>
            </div>
          </header>
          <Outlet />
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
