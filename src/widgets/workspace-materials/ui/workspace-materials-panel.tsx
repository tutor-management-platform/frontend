import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeftIcon, ChevronRightIcon, LibraryIcon, RefreshCwIcon } from 'lucide-react'

import { MaterialRow, MaterialRowSkeleton, useWorkspaceMaterials } from '@/entities/material'
import { MaterialPrimaryAction } from '@/features/material-open'
import { AttachMaterialDialog } from '@/features/workspace-material-attach'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui'
import { DataSwap, dataState } from '@/shared/lib'
import { AttachedMaterialActions } from './attached-material-actions'

const PAGE_SIZE = 10

interface WorkspaceMaterialsPanelProps {
  workspaceId: string
  page: number
  onPageChange: (page: number) => void
}

export function WorkspaceMaterialsPanel({
  workspaceId,
  page,
  onPageChange,
}: WorkspaceMaterialsPanelProps) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false

  const materialsQuery = useWorkspaceMaterials({ workspaceId, page, size: PAGE_SIZE })

  const materials = materialsQuery.data?.content ?? []
  const attachedIds = materials.map((material) => material.id)
  const totalPages = materialsQuery.data?.totalPages ?? 0
  const totalElements = materialsQuery.data?.totalElements ?? 0

  return (
    <div className="relative flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          {t('workspaceMaterials.count', { count: totalElements })}
        </p>
        <AttachMaterialDialog workspaceId={workspaceId} attachedIds={attachedIds} />
      </div>

      <DataSwap
        state={dataState(materialsQuery.status, materials.length === 0)}
        className="flex flex-col gap-3"
      >
        {materialsQuery.isPending && (
          <Card className="divide-y overflow-hidden p-0">
            {Array.from({ length: 3 }).map((_, index) => (
              // eslint-disable-next-line @eslint-react/no-array-index-key
              <MaterialRowSkeleton key={`workspace-material-skeleton-${index}`} />
            ))}
          </Card>
        )}

        {materialsQuery.isError && (
          <Alert variant="destructive">
            <AlertTitle>{t('workspaceMaterials.error.title')}</AlertTitle>
            <AlertDescription>{t('workspaceMaterials.error.description')}</AlertDescription>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-fit"
              onClick={() => void materialsQuery.refetch()}
            >
              <RefreshCwIcon data-icon="inline-start" />
              {t('common.retry')}
            </Button>
          </Alert>
        )}

        {materialsQuery.isSuccess && materials.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LibraryIcon />
              </EmptyMedia>
              <EmptyTitle>{t('workspaceMaterials.empty.title')}</EmptyTitle>
              <EmptyDescription>{t('workspaceMaterials.empty.description')}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <AttachMaterialDialog workspaceId={workspaceId} attachedIds={attachedIds} />
            </EmptyContent>
          </Empty>
        )}

        {materialsQuery.isSuccess && materials.length > 0 && (
          <Card className="divide-y overflow-hidden p-0">
            <AnimatePresence initial={false} mode="popLayout">
              {materials.map((material) => (
                <motion.div
                  key={material.id}
                  layout={!reducedMotion}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                >
                  <MaterialRow
                    material={material}
                    date={material.attachedAt}
                    primaryAction={<MaterialPrimaryAction material={material} />}
                    actions={
                      <AttachedMaterialActions workspaceId={workspaceId} material={material} />
                    }
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-1">
            <p className="text-muted-foreground text-xs">
              {t('materials.pagination.position', { page: page + 1, total: totalPages })}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => onPageChange(page - 1)}
              >
                <ChevronLeftIcon data-icon="inline-start" />
                {t('materials.pagination.previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => onPageChange(page + 1)}
              >
                {t('materials.pagination.next')}
                <ChevronRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </div>
        )}
      </DataSwap>
    </div>
  )
}
