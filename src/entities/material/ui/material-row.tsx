import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/shared/ui'
import { formatFileSize } from '@/shared/lib'
import { fileExtensionOf } from '../model/file-kind'
import type { Material } from '../model/types'
import { FileTypeIcon } from './file-type-icon'

interface MaterialRowProps {
  material: Material
  actions?: ReactNode
  primaryAction?: ReactNode
  categoryLabel?: ReactNode
  date?: string
}

export function MaterialRow({
  material,
  actions,
  primaryAction,
  categoryLabel,
  date,
}: MaterialRowProps) {
  const { i18n } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false

  const extension = fileExtensionOf(material.fileName)
  const shownDate = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(
    new Date(date ?? material.createdAt),
  )

  return (
    <motion.div
      layout={!reducedMotion}
      className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/40 sm:gap-4 sm:px-4"
    >
      <FileTypeIcon mimeType={material.mimeType} className="size-10 rounded-lg" />

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-medium" title={material.title}>
          {material.title}
        </p>
        <p className="truncate text-xs text-muted-foreground" title={material.fileName}>
          {material.fileName}
        </p>
      </div>

      {categoryLabel && <span className="hidden sm:inline">{categoryLabel}</span>}

      {extension && (
        <Badge
          variant="secondary"
          className="hidden rounded-full border-transparent font-mono text-[11px] tracking-widest sm:inline-flex"
        >
          {extension}
        </Badge>
      )}

      <span className="hidden w-20 shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:inline">
        {formatFileSize(material.fileSizeBytes, i18n.language)}
      </span>

      <span className="hidden w-28 shrink-0 text-right text-xs tabular-nums text-muted-foreground lg:inline">
        {shownDate}
      </span>

      <div className="flex shrink-0 items-center gap-1">
        <span className="hidden sm:inline">{primaryAction}</span>
        {actions}
      </div>
    </motion.div>
  )
}
