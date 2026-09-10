import { cn } from '@/shared/lib/utils'
import { FILE_KIND_ICONS, fileKindOf } from '../model/file-kind'
import type { FileKind } from '../model/file-kind'

const TINTS: Record<FileKind, string> = {
  pdf: 'bg-file-pdf/10 text-file-pdf',
  document: 'bg-file-document/10 text-file-document',
  spreadsheet: 'bg-file-spreadsheet/10 text-file-spreadsheet',
  presentation: 'bg-file-presentation/10 text-file-presentation',
  image: 'bg-file-image/10 text-file-image',
  video: 'bg-file-video/10 text-file-video',
  audio: 'bg-file-audio/10 text-file-audio',
  archive: 'bg-file-archive/10 text-file-archive',
  text: 'bg-file-text/10 text-file-text',
  other: 'bg-muted text-muted-foreground',
}

interface FileTypeIconProps {
  mimeType: string
  className?: string
}

export function FileTypeIcon({ mimeType, className }: FileTypeIconProps) {
  const kind = fileKindOf(mimeType)
  const Icon = FILE_KIND_ICONS[kind]

  return (
    <div
      data-kind={kind}
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-xl',
        TINTS[kind],
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </div>
  )
}

export { TINTS as FILE_KIND_TINTS }
