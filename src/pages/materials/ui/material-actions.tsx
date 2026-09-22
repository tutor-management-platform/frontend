import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  DownloadIcon,
  ExternalLinkIcon,
  MoreVerticalIcon,
  PencilIcon,
  TagIcon,
  Trash2Icon,
} from 'lucide-react'

import type { Material } from '@/entities/material'
import { isPreviewable } from '@/entities/material'
import { DeleteMaterialDialog } from '@/features/material-delete'
import { EditMaterialDialog, MaterialCategoryItems } from '@/features/material-edit'
import { useMaterialFile } from '@/features/material-open'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Spinner,
} from '@/shared/ui'

interface MaterialActionsProps {
  material: Material
}

export function MaterialActions({ material }: MaterialActionsProps) {
  const { t } = useTranslation()
  const { open: openFile, download, pendingId } = useMaterialFile()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const isBusy = pendingId === material.id
  const canOpen = isPreviewable(material.mimeType)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="size-11 shrink-0"
              aria-label={t('materials.actions.menu', { title: material.title })}
            >
              {isBusy ? <Spinner /> : <MoreVerticalIcon />}
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48">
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
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <TagIcon />
                {t('materials.category.trigger')}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-52">
                <MaterialCategoryItems material={material} />
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <PencilIcon />
              {t('materials.actions.edit')}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2Icon />
              {t('materials.actions.delete')}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditMaterialDialog material={material} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteMaterialDialog material={material} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  )
}
