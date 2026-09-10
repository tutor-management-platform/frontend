import type { LucideIcon } from 'lucide-react'
import {
  FileArchiveIcon,
  FileCodeIcon,
  FileImageIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileTypeIcon,
  FileVideoIcon,
  FileVolumeIcon,
  PaperclipIcon,
  PresentationIcon,
} from 'lucide-react'

export type FileKind =
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'image'
  | 'video'
  | 'audio'
  | 'archive'
  | 'text'
  | 'other'

const EXACT_TYPES: Record<string, FileKind> = {
  'application/pdf': 'pdf',
  'application/msword': 'document',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document',
  'application/vnd.oasis.opendocument.text': 'document',
  'application/rtf': 'document',
  'application/vnd.ms-excel': 'spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'spreadsheet',
  'application/vnd.oasis.opendocument.spreadsheet': 'spreadsheet',
  'text/csv': 'spreadsheet',
  'application/vnd.ms-powerpoint': 'presentation',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'presentation',
  'application/vnd.oasis.opendocument.presentation': 'presentation',
  'application/zip': 'archive',
  'application/x-7z-compressed': 'archive',
  'application/vnd.rar': 'archive',
  'application/x-tar': 'archive',
  'application/gzip': 'archive',
}

export const FILE_KIND_ICONS: Record<FileKind, LucideIcon> = {
  pdf: FileTextIcon,
  document: FileTypeIcon,
  spreadsheet: FileSpreadsheetIcon,
  presentation: PresentationIcon,
  image: FileImageIcon,
  video: FileVideoIcon,
  audio: FileVolumeIcon,
  archive: FileArchiveIcon,
  text: FileCodeIcon,
  other: PaperclipIcon,
}

// Kinds a browser renders on its own. Everything else (docx, xlsx, archives)
// can only be downloaded — offering "open" for those would just download twice.
const PREVIEWABLE: ReadonlySet<FileKind> = new Set<FileKind>([
  'pdf',
  'image',
  'video',
  'audio',
  'text',
])

export function fileKindOf(mimeType: string): FileKind {
  const type = mimeType.toLowerCase().split(';').at(0)?.trim() ?? ''

  if (type in EXACT_TYPES) return EXACT_TYPES[type]
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('video/')) return 'video'
  if (type.startsWith('audio/')) return 'audio'
  if (type.startsWith('text/')) return 'text'

  return 'other'
}

export function isPreviewable(mimeType: string): boolean {
  return PREVIEWABLE.has(fileKindOf(mimeType))
}

/** Short uppercase extension for the type pill — "PDF", "DOCX", "PNG". */
export function fileExtensionOf(fileName: string): string | undefined {
  const parts = fileName.split('.')
  if (parts.length < 2) return undefined

  const extension = parts.at(-1)
  return extension && extension.length <= 5 ? extension.toUpperCase() : undefined
}
