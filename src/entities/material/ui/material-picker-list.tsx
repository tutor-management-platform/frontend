import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeftIcon, ChevronRightIcon, LibraryIcon, RefreshCwIcon } from 'lucide-react'

import { formatFileSize } from '@/shared/lib'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui'
import { useMaterials } from '../api/queries'
import type { Material } from '../model/types'
import { FileTypeIcon } from './file-type-icon'
import { MaterialRowSkeleton } from './material-row-skeleton'

const PAGE_SIZE = 8

interface MaterialPickerListProps {
  /** Fetch only while the surrounding dialog is open. */
  enabled: boolean
  /** The button that picks a material; the caller knows what picking means. */
  action: (material: Material) => ReactNode
}

// The tutor's library, one page at a time, for dialogs that attach a material
// somewhere (a workspace, a homework).
export function MaterialPickerList({ enabled, action }: MaterialPickerListProps) {
  const { t, i18n } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const [page, setPage] = useState(0)

  const libraryQuery = useMaterials({ page, size: PAGE_SIZE, enabled })
  const totalPages = libraryQuery.data?.totalPages ?? 0

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {libraryQuery.isPending && (
        <div className="divide-y rounded-xl border">
          {Array.from({ length: 4 }).map((_, index) => (
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <MaterialRowSkeleton key={`library-skeleton-${index}`} />
          ))}
        </div>
      )}

      {libraryQuery.isError && (
        <Alert variant="destructive">
          <AlertTitle>{t('materials.error.title')}</AlertTitle>
          <AlertDescription>{t('materials.error.description')}</AlertDescription>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-fit"
            onClick={() => void libraryQuery.refetch()}
          >
            <RefreshCwIcon data-icon="inline-start" />
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {libraryQuery.isSuccess && libraryQuery.data.content.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LibraryIcon />
            </EmptyMedia>
            <EmptyTitle>{t('materials.picker.empty.title')}</EmptyTitle>
            <EmptyDescription>{t('materials.picker.empty.description')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {libraryQuery.isSuccess && libraryQuery.data.content.length > 0 && (
        <ul className="flex max-h-[min(24rem,50vh)] w-full flex-col divide-y overflow-x-hidden overflow-y-auto rounded-xl border">
          <AnimatePresence initial={false}>
            {libraryQuery.data.content.map((material) => (
              <motion.li
                key={material.id}
                layout={!reducedMotion}
                className="flex min-w-0 items-center gap-3 px-3 py-2.5"
              >
                <FileTypeIcon mimeType={material.mimeType} className="size-9 rounded-lg" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="truncate text-sm font-medium" title={material.title}>
                    {material.title}
                  </p>
                  <p className="text-muted-foreground truncate text-xs">
                    {formatFileSize(material.fileSizeBytes, i18n.language)}
                  </p>
                </div>
                {action(material)}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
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
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeftIcon data-icon="inline-start" />
              {t('materials.pagination.previous')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
            >
              {t('materials.pagination.next')}
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
