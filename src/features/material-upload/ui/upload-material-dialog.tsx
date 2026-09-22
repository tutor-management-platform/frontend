import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, ReactElement, ReactNode } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { CloudUploadIcon, XIcon } from 'lucide-react'

import { FileTypeIcon } from '@/entities/material'
import { CategoryDot, useMaterialCategories } from '@/entities/material-category'
import { formatFileSize } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Progress,
  ProgressIndicator,
  ProgressTrack,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@/shared/ui'
import { useUploadMaterial } from '../api/mutations'

interface UploadMaterialDialogProps {
  children?: ReactNode
}

const NO_CATEGORY = 'NONE'

function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^./\\]+$/, '')
  return (withoutExtension || fileName).slice(0, 255)
}

export function UploadMaterialDialog({ children }: UploadMaterialDialogProps) {
  const { t, i18n } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File>()
  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState(0)

  const uploadMutation = useUploadMaterial()
  const categoriesQuery = useMaterialCategories()

  const form = useForm({
    defaultValues: { title: '', description: '', categoryId: NO_CATEGORY },
    validators: {
      onChange({ value }) {
        if (!value.title.trim()) return t('materials.upload.errors.titleRequired')
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      if (!file) return

      try {
        await uploadMutation.mutateAsync({
          file,
          title: value.title.trim(),
          description: value.description.trim(),
          categoryId: value.categoryId === NO_CATEGORY ? undefined : value.categoryId,
          onProgress: setProgress,
        })
        closeAndReset(false)
      } catch {
        setProgress(0)
      }
    },
  })

  function pickFile(next: File | undefined) {
    if (!next) return

    setFile(next)
    setProgress(0)
    if (!form.state.values.title.trim()) {
      form.setFieldValue('title', titleFromFileName(next.name))
    }
  }

  function closeAndReset(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) return

    setFile(undefined)
    setProgress(0)
    setIsDragging(false)
    form.reset()
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    pickFile(event.dataTransfer.files.item(0) ?? undefined)
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    pickFile(event.target.files?.item(0) ?? undefined)
  }

  const isUploading = uploadMutation.isPending

  return (
    <Dialog open={open} onOpenChange={closeAndReset}>
      <DialogTrigger
        render={
          (children || (
            <Button size="sm">
              <CloudUploadIcon data-icon="inline-start" />
              {t('materials.upload.trigger')}
            </Button>
          )) as ReactElement
        }
      />
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t('materials.upload.title')}</DialogTitle>
          <DialogDescription>{t('materials.upload.description')}</DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="material-file">{t('materials.upload.fields.file')}</FieldLabel>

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
                    aria-label={t('materials.upload.fields.clear')}
                    onClick={() => {
                      setFile(undefined)
                      setProgress(0)
                    }}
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
                  <p className="text-sm text-muted-foreground">{t('materials.upload.dropzone')}</p>
                  <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
                    {t('materials.upload.fields.choose')}
                  </Button>
                </div>
              )}

              <input
                ref={inputRef}
                id="material-file"
                type="file"
                className="sr-only"
                onChange={onInputChange}
              />
            </Field>

            <form.Field name="title">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>
                      {t('materials.fields.title')}
                    </FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      disabled={isUploading}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={invalid || undefined}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="description">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>
                    {t('materials.fields.description')}
                  </FieldLabel>
                  <Textarea
                    id={field.name}
                    name={field.name}
                    rows={3}
                    value={field.state.value}
                    disabled={isUploading}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                  <FieldDescription>{t('materials.fields.descriptionHint')}</FieldDescription>
                </Field>
              )}
            </form.Field>

            {categoriesQuery.data && categoriesQuery.data.length > 0 && (
              <form.Field name="categoryId">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {t('materials.fields.category')}
                    </FieldLabel>
                    <Select
                      value={field.state.value}
                      disabled={isUploading}
                      onValueChange={(value) => field.handleChange(value as string)}
                    >
                      <SelectTrigger id={field.name} className="w-full">
                        <SelectValue>
                          {(value: unknown) => {
                            const selected = categoriesQuery.data?.find(
                              (category) => category.id === value,
                            )

                            return selected ? (
                              <span className="flex items-center gap-2">
                                <CategoryDot color={selected.color} />
                                {selected.name}
                              </span>
                            ) : (
                              t('materials.fields.categoryNone')
                            )
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_CATEGORY}>
                          {t('materials.fields.categoryNone')}
                        </SelectItem>
                        {categoriesQuery.data.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            <span className="flex items-center gap-2">
                              <CategoryDot color={category.color} />
                              {category.name}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>
            )}

            {isUploading && (
              <Progress value={progress}>
                <ProgressTrack>
                  <ProgressIndicator />
                </ProgressTrack>
              </Progress>
            )}
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" disabled={isUploading} />}>
              {t('common.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.values.title}>
              {(title) => (
                <Button type="submit" disabled={!file || !title.trim() || isUploading}>
                  {isUploading && <Spinner data-icon="inline-start" />}
                  {isUploading
                    ? t('materials.upload.uploading', { percent: progress })
                    : t('materials.upload.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
