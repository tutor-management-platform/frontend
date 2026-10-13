import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  LayoutGridIcon,
  LibraryIcon,
  ListIcon,
  RefreshCwIcon,
} from 'lucide-react'

import {
  MaterialCard,
  MaterialCardSkeleton,
  MaterialRow,
  MaterialRowSkeleton,
  useMaterials,
} from '@/entities/material'
import { useMaterialCategories } from '@/entities/material-category'
import { ManageCategoriesDialog } from '@/features/material-category-manage'
import { MaterialCategoryFilter } from '@/features/material-filter'
import { MaterialCategoryPicker } from '@/features/material-edit'
import { MaterialPrimaryAction } from '@/features/material-open'
import { UploadMaterialDialog } from '@/features/material-upload'
import { DataSwap, dataState, useEntranceVariants } from '@/shared/lib'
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
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'
import { MaterialActions } from './ui/material-actions'

const PAGE_SIZE = 12
const VIEW_STORAGE_KEY = 'materials.view'

type MaterialsView = 'grid' | 'list'

function storedView(): MaterialsView {
  return localStorage.getItem(VIEW_STORAGE_KEY) === 'list' ? 'list' : 'grid'
}

interface MaterialsPageProps {
  page: number
  categoryId?: string
}

export function MaterialsPage({ page, categoryId }: MaterialsPageProps) {
  const { t } = useTranslation()
  const { container, item } = useEntranceVariants()
  const navigate = useNavigate()

  const [view, setView] = useState<MaterialsView>(storedView)
  const materialsQuery = useMaterials({ page, categoryId, size: PAGE_SIZE })
  const categoriesQuery = useMaterialCategories()

  const goToPage = (next: number) => {
    void navigate({ to: '/materials', search: { categoryId, page: next } })
  }

  const totalPages = materialsQuery.data?.totalPages ?? 0
  const totalElements = materialsQuery.data?.totalElements ?? 0
  const isList = view === 'list'

  function changeView(next: MaterialsView) {
    setView(next)
    localStorage.setItem(VIEW_STORAGE_KEY, next)
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
    >
      <motion.div
        variants={item}
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-medium tracking-tight">{t('materials.header.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('materials.header.count', { count: totalElements })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ManageCategoriesDialog />
          <ToggleGroup
            value={[view]}
            aria-label={t('materials.view.label')}
            onValueChange={(next) => changeView(next.at(0) === 'list' ? 'list' : 'grid')}
          >
            <ToggleGroupItem
              value="grid"
              variant="outline"
              size="sm"
              aria-label={t('materials.view.grid')}
            >
              <LayoutGridIcon />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="list"
              variant="outline"
              size="sm"
              aria-label={t('materials.view.list')}
            >
              <ListIcon />
            </ToggleGroupItem>
          </ToggleGroup>
          <UploadMaterialDialog />
        </div>
      </motion.div>

      <motion.div variants={item}>
        <MaterialCategoryFilter
          categories={categoriesQuery.data ?? []}
          categoryId={categoryId}
          isPending={categoriesQuery.isPending}
        />
      </motion.div>

      <motion.div variants={item} className="relative">
        <DataSwap state={dataState(materialsQuery.status, totalElements === 0)}>
          {materialsQuery.isPending &&
            (isList ? (
              <Card className="divide-y overflow-hidden p-0">
                {Array.from({ length: 6 }).map((_, index) => (
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  <MaterialRowSkeleton key={`material-row-skeleton-${index}`} />
                ))}
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  <MaterialCardSkeleton key={`material-skeleton-${index}`} />
                ))}
              </div>
            ))}

          {materialsQuery.isError && (
            <Alert variant="destructive">
              <AlertTitle>{t('materials.error.title')}</AlertTitle>
              <AlertDescription>{t('materials.error.description')}</AlertDescription>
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

          {materialsQuery.isSuccess && totalElements === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <LibraryIcon />
                </EmptyMedia>
                <EmptyTitle>{t('materials.empty.title')}</EmptyTitle>
                <EmptyDescription>{t('materials.empty.description')}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <UploadMaterialDialog />
              </EmptyContent>
            </Empty>
          )}

          {materialsQuery.isSuccess &&
            materialsQuery.data.content.length > 0 &&
            (isList ? (
              <Card className="divide-y overflow-hidden p-0">
                <AnimatePresence initial={false}>
                  {materialsQuery.data.content.map((material) => (
                    <MaterialRow
                      key={material.id}
                      material={material}
                      actions={<MaterialActions material={material} />}
                      primaryAction={<MaterialPrimaryAction material={material} />}
                      categoryLabel={<MaterialCategoryPicker material={material} />}
                    />
                  ))}
                </AnimatePresence>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {materialsQuery.data.content.map((material) => (
                    <MaterialCard
                      key={material.id}
                      material={material}
                      actions={<MaterialActions material={material} />}
                      footerAction={<MaterialPrimaryAction material={material} />}
                      categoryLabel={<MaterialCategoryPicker material={material} />}
                    />
                  ))}
                </AnimatePresence>
              </div>
            ))}
        </DataSwap>
      </motion.div>

      {totalPages > 1 && (
        <motion.div variants={item} className="flex items-center justify-between px-2">
          <p className="text-xs text-muted-foreground">
            {t('materials.pagination.position', { page: page + 1, total: totalPages })}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeftIcon data-icon="inline-start" />
              {t('materials.pagination.previous')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => goToPage(page + 1)}
            >
              {t('materials.pagination.next')}
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
