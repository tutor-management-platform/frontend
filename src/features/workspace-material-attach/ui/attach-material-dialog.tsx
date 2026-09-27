import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LibraryIcon,
  PaperclipIcon,
  PlusIcon,
  RefreshCwIcon,
} from 'lucide-react'

import { FileTypeIcon, MaterialRowSkeleton, useMaterials } from '@/entities/material'
import type { Material } from '@/entities/material'
import { formatFileSize } from '@/shared/lib'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Spinner,
} from '@/shared/ui'
import { useAttachMaterial } from '../api/mutations'

const PAGE_SIZE = 8

interface AttachMaterialDialogProps {
  workspaceId: string
  attachedIds: string[]
}

export function AttachMaterialDialog({ workspaceId, attachedIds }: AttachMaterialDialogProps) {
  const { t, i18n } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false

  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [justAttached, setJustAttached] = useState<string[]>([])

  const libraryQuery = useMaterials({ page, size: PAGE_SIZE })
  const attachMutation = useAttachMaterial(workspaceId)

  const totalPages = libraryQuery.data?.totalPages ?? 0
  const attached = new Set([...attachedIds, ...justAttached])

  function attach(material: Material) {
    attachMutation.mutate(material.id, {
      onSuccess: () => setJustAttached((current) => [...current, material.id]),
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          setPage(0)
          setJustAttached([])
        }
      }}
    >
      <DialogTrigger
        render={
          <Button size="sm">
            <PlusIcon data-icon="inline-start" />
            {t('workspaceMaterials.attach.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('workspaceMaterials.attach.title')}</DialogTitle>
          <DialogDescription>{t('workspaceMaterials.attach.description')}</DialogDescription>
        </DialogHeader>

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
                <EmptyTitle>{t('workspaceMaterials.attach.emptyLibrary.title')}</EmptyTitle>
                <EmptyDescription>
                  {t('workspaceMaterials.attach.emptyLibrary.description')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}

          {libraryQuery.isSuccess && libraryQuery.data.content.length > 0 && (
            <ul className="flex max-h-[min(24rem,50vh)] w-full flex-col divide-y overflow-x-hidden overflow-y-auto rounded-xl border">
              <AnimatePresence initial={false}>
                {libraryQuery.data.content.map((material) => {
                  const isAttached = attached.has(material.id)
                  const isBusy =
                    attachMutation.isPending && attachMutation.variables === material.id

                  return (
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
                      <Button
                        variant={isAttached ? 'ghost' : 'outline'}
                        size="sm"
                        className="shrink-0"
                        disabled={isAttached || isBusy}
                        onClick={() => attach(material)}
                      >
                        {isBusy ? (
                          <Spinner data-icon="inline-start" />
                        ) : isAttached ? (
                          <CheckIcon data-icon="inline-start" />
                        ) : (
                          <PaperclipIcon data-icon="inline-start" />
                        )}
                        {isAttached
                          ? t('workspaceMaterials.attach.attached')
                          : t('workspaceMaterials.attach.submit')}
                      </Button>
                    </motion.li>
                  )
                })}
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

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline">{t('workspaceMaterials.attach.done')}</Button>}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
