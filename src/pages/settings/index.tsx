import { useState } from 'react'
import { motion } from 'framer-motion'
import { SlidersHorizontalIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { type UserRole, useSession } from '@/entities/user'
import { type ConsentResult, useConsentResultToast } from '@/features/integration-access'
import { useEntranceVariants } from '@/shared/lib'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/ui'
import { IntegrationsPanel } from '@/widgets/integrations'

// A section lists the roles it is for; the tab bar shows only the ones the
// signed-in user can use.
const SECTIONS = [{ value: 'integrations', roles: ['TUTOR'] }] as const satisfies ReadonlyArray<{
  value: string
  roles: readonly UserRole[]
}>

type SettingsSection = (typeof SECTIONS)[number]['value']

interface SettingsPageProps {
  consentResult: ConsentResult
  onConsentResultReported: () => void
}

export function SettingsPage({ consentResult, onConsentResultReported }: SettingsPageProps) {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()
  const session = useSession()
  const [tab, setTab] = useState<SettingsSection>('integrations')

  useConsentResultToast(consentResult, onConsentResultReported)

  const role = session.data?.role
  const sections = SECTIONS.filter((section) =>
    role ? (section.roles as readonly UserRole[]).includes(role) : false,
  )

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-6 p-4 md:p-6"
    >
      <motion.div variants={item} className="flex flex-col gap-1">
        <h1 className="text-xl font-medium tracking-tight">{t('settings.header.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('settings.header.description')}</p>
      </motion.div>

      <motion.div variants={item}>
        {sections.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SlidersHorizontalIcon />
              </EmptyMedia>
              <EmptyTitle>{t('settings.empty.title')}</EmptyTitle>
              <EmptyDescription>{t('settings.empty.description')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(next) => setTab(next as SettingsSection)}
            className="gap-0"
          >
            <div className="-mx-4 overflow-x-auto border-b px-4 md:-mx-6 md:px-6">
              <TabsList variant="line" className="h-10 w-fit gap-1 p-0">
                {sections.map((section) => (
                  <TabsTrigger key={section.value} value={section.value} className="px-3 group-data-horizontal/tabs:after:bottom-0">
                    {t(`settings.tabs.${section.value}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <TabsContent value="integrations" className="min-w-0 pt-5">
              <IntegrationsPanel />
            </TabsContent>
          </Tabs>
        )}
      </motion.div>
    </motion.div>
  )
}
