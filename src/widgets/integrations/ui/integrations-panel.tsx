import { PlugIcon, RefreshCwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useIntegrations } from '@/entities/integration'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardHeader,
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
    <section className="relative flex max-w-2xl flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t('settings.integrations.description')}</p>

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
    <Card className="rounded-2xl" aria-hidden>
      <CardHeader className="flex items-center gap-3">
        <Skeleton className="size-10 shrink-0 rounded-xl" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3.5 w-40" />
        </div>
      </CardHeader>
      <CardContent>
        <Skeleton className="h-28 rounded-xl" />
      </CardContent>
    </Card>
  )
}
