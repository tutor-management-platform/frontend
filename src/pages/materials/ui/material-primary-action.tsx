import { useTranslation } from 'react-i18next'
import { DownloadIcon, ExternalLinkIcon } from 'lucide-react'

import type { Material } from '@/entities/material'
import { isPreviewable } from '@/entities/material'
import { useMaterialFile } from '@/features/material-open'
import { Button, Spinner } from '@/shared/ui'

interface MaterialPrimaryActionProps {
  material: Material
}

/**
 * One-tap action on the card: previewable files open in a tab, the rest
 * download. The full set lives in the kebab menu.
 */
export function MaterialPrimaryAction({ material }: MaterialPrimaryActionProps) {
  const { t } = useTranslation()
  const { open, download, pendingId } = useMaterialFile()

  const canOpen = isPreviewable(material.mimeType)
  const isBusy = pendingId === material.id

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isBusy}
      onClick={() => void (canOpen ? open(material) : download(material))}
    >
      {isBusy ? (
        <Spinner data-icon="inline-start" />
      ) : canOpen ? (
        <ExternalLinkIcon data-icon="inline-start" />
      ) : (
        <DownloadIcon data-icon="inline-start" />
      )}
      {canOpen ? t('materials.actions.open') : t('materials.actions.download')}
    </Button>
  )
}
