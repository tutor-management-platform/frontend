import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

import { Badge, Card } from '@/shared/ui'
import { formatFileSize } from '@/shared/lib'
import { fileExtensionOf } from '../model/file-kind'
import type { Material } from '../model/types'
import { FileTypeIcon } from './file-type-icon'

interface MaterialCardProps {
  material: Material
  actions?: ReactNode
  footerAction?: ReactNode
  categoryLabel?: ReactNode
}

export function MaterialCard({
  material,
  actions,
  footerAction,
  categoryLabel,
}: MaterialCardProps) {
  const { t, i18n } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false

  const extension = fileExtensionOf(material.fileName)
  const createdAt = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
    new Date(material.createdAt),
  )

  return (
    <motion.div
      layout={!reducedMotion}
      whileHover={reducedMotion ? undefined : { y: -2 }}
      transition={{ type: 'spring', visualDuration: 0.25, bounce: 0 }}
      className="h-full"
    >
      <Card className="flex h-full flex-col gap-4 p-4">
        <div className="flex items-start gap-3">
          <FileTypeIcon mimeType={material.mimeType} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="truncate font-medium" title={material.title}>
              {material.title}
            </p>
            <p className="truncate text-xs text-muted-foreground" title={material.fileName}>
              {material.fileName}
            </p>
          </div>
          {actions}
        </div>

        <p
          className="line-clamp-2 min-h-8 text-sm text-muted-foreground"
          title={material.description || undefined}
        >
          {material.description || t('materials.card.noDescription')}
        </p>

        <div className="mt-auto flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/40 px-3 py-2">
            {extension && (
              <Badge
                variant="secondary"
                className="rounded-full border-transparent font-mono text-[11px] tracking-widest"
              >
                {extension}
              </Badge>
            )}
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatFileSize(material.fileSizeBytes, i18n.language)}
            </span>
            <span aria-hidden className="text-xs text-muted-foreground">
              ·
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">{createdAt}</span>
            {categoryLabel && <span className="ml-auto">{categoryLabel}</span>}
          </div>
          {footerAction}
        </div>
      </Card>
    </motion.div>
  )
}
