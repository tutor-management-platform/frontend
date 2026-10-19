import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CloudUploadIcon, XIcon } from 'lucide-react'

import { FileTypeIcon } from '@/entities/material'
import { formatFileSize } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Progress,
  Spinner,
} from '@/shared/ui'
import { useAttachHomeworkFile } from '../api/mutations'

interface UploadFileDialogProps {
  homeworkId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UploadFileDialog({ homeworkId, open, onOpenChange }: UploadFileDialogProps) {
  const { t, i18n } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File>()
  const [saveToLibrary, setSaveToLibrary] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const attachMutation = useAttachHomeworkFile(homeworkId)
  const isUploading = attachMutation.isPending

  // The input keeps its value after the chosen file is dropped, so picking
  // the same file again would not fire a change; empty it alongside.
  function clearFile() {
    setFile(undefined)
    if (inputRef.current) inputRef.current.value = ''
  }

  function closeAndReset(nextOpen: boolean) {
    onOpenChange(nextOpen)
    if (nextOpen) return
    clearFile()
    setSaveToLibrary(false)
    setProgress(0)
    setIsDragging(false)
  }

  function pickFile(next: File | undefined) {
    if (!next) return
    setFile(next)
    setProgress(0)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    pickFile(event.dataTransfer.files.item(0) ?? undefined)
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    pickFile(event.target.files?.item(0) ?? undefined)
  }

  function submit() {
    if (!file) return
    attachMutation.mutate(
      { file, saveToLibrary, onProgress: setProgress },
      { onSuccess: () => closeAndReset(false), onError: () => setProgress(0) },
    )
  }

  return (
    <Dialog open={open} onOpenChange={closeAndReset}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t('homeworks.attachments.upload.title')}</DialogTitle>
          <DialogDescription>{t('homeworks.attachments.upload.description')}</DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="homework-attachment-file">
                {t('homeworks.attachments.upload.file')}
              </FieldLabel>
              {file ? (
                <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
                  <FileTypeIcon mimeType={file.type} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{file.name}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {formatFileSize(file.size, i18n.language)}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    disabled={isUploading}
                    aria-label={t('homeworks.attachments.upload.clear')}
                    onClick={clearFile}
                  >
                    <XIcon />
                  </Button>
                </div>
              ) : (
                <div
                  onDragOver={(event) => {
                    event.preventDefault()
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={onDrop}
                  className={cn(
                    'flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center transition-colors',
                    isDragging ? 'border-primary bg-primary/5' : 'border-border bg-muted/20',
                  )}
                >
                  <CloudUploadIcon className="size-6 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-muted-foreground">
                    {t('homeworks.attachments.upload.dropzone')}
                  </p>
                  <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
                    {t('homeworks.attachments.upload.choose')}
                  </Button>
                </div>
              )}
              <input
                ref={inputRef}
                id="homework-attachment-file"
                type="file"
                className="sr-only"
                onChange={onInputChange}
              />
            </Field>

            <Field orientation="horizontal">
              <Checkbox
                id="homework-attachment-save"
                checked={saveToLibrary}
                disabled={isUploading}
                onCheckedChange={(checked) => setSaveToLibrary(checked)}
              />
              <div className="flex flex-col gap-1">
                <FieldLabel htmlFor="homework-attachment-save">
                  {t('homeworks.attachments.upload.saveToLibrary')}
                </FieldLabel>
                <FieldDescription>
                  {t('homeworks.attachments.upload.saveToLibraryHint')}
                </FieldDescription>
              </div>
            </Field>

            {isUploading && (
              <Progress
                value={progress}
                aria-label={t('homeworks.attachments.upload.progress', { percent: progress })}
              />
            )}
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" disabled={isUploading} />}>
              {t('common.cancel')}
            </DialogClose>
            <Button type="submit" disabled={!file || isUploading}>
              {isUploading && <Spinner data-icon="inline-start" />}
              {t('homeworks.attachments.upload.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
