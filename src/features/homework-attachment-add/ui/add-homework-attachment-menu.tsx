import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CloudUploadIcon, LibraryIcon, Link2Icon, PlusIcon } from 'lucide-react'

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui'
import { AddLinkDialog } from './add-link-dialog'
import { PickMaterialDialog } from './pick-material-dialog'
import { UploadFileDialog } from './upload-file-dialog'

type AddAction = 'upload' | 'link' | 'library'

interface AddHomeworkAttachmentMenuProps {
  homeworkId: string
  attachedMaterialIds: readonly string[]
}

export function AddHomeworkAttachmentMenu({
  homeworkId,
  attachedMaterialIds,
}: AddHomeworkAttachmentMenuProps) {
  const { t } = useTranslation()
  const [action, setAction] = useState<AddAction>()
  const toggle = (target: AddAction) => (open: boolean) => setAction(open ? target : undefined)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" size="sm">
              <PlusIcon data-icon="inline-start" />
              {t('homeworks.attachments.add')}
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem onClick={() => setAction('upload')}>
            <CloudUploadIcon />
            {t('homeworks.attachments.menu.upload')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setAction('link')}>
            <Link2Icon />
            {t('homeworks.attachments.menu.link')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setAction('library')}>
            <LibraryIcon />
            {t('homeworks.attachments.menu.library')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UploadFileDialog
        homeworkId={homeworkId}
        open={action === 'upload'}
        onOpenChange={toggle('upload')}
      />
      <AddLinkDialog homeworkId={homeworkId} open={action === 'link'} onOpenChange={toggle('link')} />
      <PickMaterialDialog
        homeworkId={homeworkId}
        attachedIds={attachedMaterialIds}
        open={action === 'library'}
        onOpenChange={toggle('library')}
      />
    </>
  )
}
