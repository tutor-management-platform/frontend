import { useTranslation } from 'react-i18next'
import { DownloadIcon, ExternalLinkIcon, MoreVerticalIcon, UnlinkIcon } from 'lucide-react'

import { isPreviewable } from '@/entities/material'
import type { AttachedMaterial } from '@/entities/material'
import { useMaterialFile } from '@/features/material-open'
import { useDetachMaterial } from '@/features/workspace-material-detach'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Spinner,
} from '@/shared/ui'

interface AttachedMaterialActionsProps {
  workspaceId: string
  material: AttachedMaterial
}

export function AttachedMaterialActions({ workspaceId, material }: AttachedMaterialActionsProps) {
  const { t } = useTranslation()
  const { open: openFile, download, pendingId } = useMaterialFile()
  const detachMutation = useDetachMaterial(workspaceId)

  const isBusy = pendingId === material.id || detachMutation.isPending
  const canOpen = isPreviewable(material.mimeType)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-label={t('workspaceMaterials.actions.menu', { title: material.title })}
          >
            {isBusy ? <Spinner /> : <MoreVerticalIcon />}
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          {canOpen && (
            <DropdownMenuItem onClick={() => void openFile(material)}>
              <ExternalLinkIcon />
              {t('materials.actions.open')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => void download(material)}>
            <DownloadIcon />
            {t('materials.actions.download')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => detachMutation.mutate(material)}>
            <UnlinkIcon />
            {t('workspaceMaterials.detach.trigger')}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
