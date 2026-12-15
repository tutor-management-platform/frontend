import { PlugIcon, RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useIntegrations } from '@/entities/integration'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Skeleton,
} from '@/shared/ui'
import { DataSwap, dataState } from '@/shared/lib'
import { IntegrationCard } from './integration-card'

export function IntegrationsPanel() {
  const { t } = useTranslation()
  const integrations = useIntegrations()

  return (
    <section className="relative flex flex-col gap-4">
      <DataSwap
        state={dataState(integrations.status, integrations.data?.length === 0)}
        className="flex flex-col gap-4"
      >
        {integrations.isPending && <IntegrationCardSkeleton />}

        {integrations.isError && (
          <Alert variant="destructive">
            <AlertTitle>{t('settings.integrations.error.title')}</AlertTitle>
            <AlertDescription>{t('settings.integrations.error.description')}</AlertDescription>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-fit"
              onClick={() => void integrations.refetch()}
            >
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </Alert>
        )}

        {integrations.isSuccess && integrations.data.length === 0 && (
          <Empty className="rounded-2xl border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PlugIcon />
              </EmptyMedia>
              <EmptyTitle>{t('settings.integrations.empty.title')}</EmptyTitle>
              <EmptyDescription>{t('settings.integrations.empty.description')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {integrations.isSuccess &&
          integrations.data.map((integration) => (
            <IntegrationCard key={integration.provider} integration={integration} />
          ))}
      </DataSwap>
    </section>
  )
}

function IntegrationCardSkeleton() {
  return (
    <Card className="gap-0 rounded-2xl py-0" aria-hidden>
      <div className="flex items-center gap-3 px-4 py-3.5">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3 w-40" />
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t px-4 py-3">
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-10 rounded-lg" />
      </div>
    </Card>
  )
}
