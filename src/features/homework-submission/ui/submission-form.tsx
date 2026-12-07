import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'
import { AlertCircleIcon, Link2Icon, PaperclipIcon, RotateCwIcon, SendIcon, XIcon } from 'lucide-react'

import type { Submission } from '@/entities/submission'
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Progress,
  Spinner,
  Textarea,
} from '@/shared/ui'
import { useRemoveSubmissionAttachment, useSubmitHomework } from '../api/mutations'
import { useSubmissionUploads } from '../model/use-uploads'
import { AddSubmissionLinkDialog } from './add-submission-link-dialog'
import { SubmissionAttachmentRow } from './submission-attachment-row'

const ICON_BUTTON = 'size-11 sm:size-8'

interface SubmissionFormProps {
  homeworkId: string
  submission: Submission | null
  overdue: boolean
}

export function SubmissionForm({ homeworkId, submission, overdue }: SubmissionFormProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const uploads = useSubmissionUploads(homeworkId)
  const removeMutation = useRemoveSubmissionAttachment(homeworkId)
  const submitMutation = useSubmitHomework(homeworkId)
  const attachments = submission?.attachments ?? []

  const form = useForm({
    defaultValues: { answer: submission?.answer ?? '' },
    onSubmit: async ({ value }) => {
      try {
        await submitMutation.mutateAsync(value.answer.trim() || undefined)
      } catch {
        // The mutation's onError owns the toast; the answer stays as typed.
      }
    },
  })

  function onFilesPicked(event: ChangeEvent<HTMLInputElement>) {
    uploads.add(Array.from(event.target.files ?? []))
    event.target.value = ''
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Field name="answer">
        {(field) => (
          <Field>
            <FieldLabel htmlFor="submission-answer">{t('submission.form.answer')}</FieldLabel>
            <Textarea
              id="submission-answer"
              name={field.name}
              rows={6}
              placeholder={t('submission.form.answerPlaceholder')}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
          </Field>
        )}
      </form.Field>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{t('submission.form.attachments')}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              <PaperclipIcon data-icon="inline-start" />
              {t('submission.form.attachFile')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setLinkOpen(true)}>
              <Link2Icon data-icon="inline-start" />
              {t('submission.form.addLink')}
            </Button>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-label={t('submission.form.attachFile')}
            onChange={onFilesPicked}
          />
        </div>

        {attachments.length === 0 && uploads.uploads.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('submission.form.noAttachments')}</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-xl border">
            {attachments.map((attachment) => (
              <SubmissionAttachmentRow
                key={attachment.id}
                {...attachment}
                actions={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={ICON_BUTTON}
                    disabled={removeMutation.isPending && removeMutation.variables === attachment.id}
                    aria-label={t('submission.remove.trigger', {
                      name: attachment.name ?? attachment.url ?? '',
                    })}
                    onClick={() => removeMutation.mutate(attachment.id)}
                  >
                    <XIcon className="size-4" />
                  </Button>
                }
              />
            ))}
            {uploads.uploads.map((upload) => (
              <SubmissionAttachmentRow
                key={upload.id}
                kind="FILE"
                name={upload.file.name}
                mimeType={upload.file.type}
                detail={
                  upload.failed ? (
                    <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
                      <AlertCircleIcon aria-hidden className="size-3.5" />
                      {t('submission.upload.failed')}
                    </p>
                  ) : (
                    <Progress
                      value={upload.progress}
                      aria-label={t('submission.upload.progress', {
                        name: upload.file.name,
                        percent: upload.progress,
                      })}
                    />
                  )
                }
                actions={
                  upload.failed && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={ICON_BUTTON}
                        aria-label={t('submission.upload.retry', { name: upload.file.name })}
                        onClick={() => uploads.retry(upload)}
                      >
                        <RotateCwIcon className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={ICON_BUTTON}
                        aria-label={t('submission.upload.dismiss', { name: upload.file.name })}
                        onClick={() => uploads.dismiss(upload)}
                      >
                        <XIcon className="size-4" />
                      </Button>
                    </>
                  )
                }
              />
            ))}
          </ul>
        )}
      </div>

      <form.Subscribe selector={(state) => state.values.answer.trim().length > 0}>
        {(hasAnswer) => {
          const hasWork = hasAnswer || attachments.length > 0
          return (
            <Field className="gap-2">
              <Button
                type="submit"
                className="h-11 w-full sm:h-9 sm:w-fit"
                disabled={!hasWork || uploads.isUploading || submitMutation.isPending}
              >
                {submitMutation.isPending ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <SendIcon data-icon="inline-start" />
                )}
                {t('submission.submit.trigger')}
              </Button>
              <FieldDescription>
                {uploads.isUploading
                  ? t('submission.submit.waitForUploads')
                  : !hasWork
                    ? t('submission.submit.nothingYet')
                    : overdue
                      ? t('submission.submit.late')
                      : t('submission.submit.hint')}
              </FieldDescription>
            </Field>
          )
        }}
      </form.Subscribe>

      <AddSubmissionLinkDialog homeworkId={homeworkId} open={linkOpen} onOpenChange={setLinkOpen} />
    </form>
  )
}
