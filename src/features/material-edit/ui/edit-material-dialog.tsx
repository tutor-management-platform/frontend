import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'

import type { Material } from '@/entities/material'
import type { UpdateMaterialRequest } from '@/shared/api'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Spinner,
  Textarea,
} from '@/shared/ui'
import { useEditMaterial } from '../api/mutations'

interface EditMaterialDialogProps {
  material: Material
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditMaterialDialog({ material, open, onOpenChange }: EditMaterialDialogProps) {
  const { t } = useTranslation()
  const editMutation = useEditMaterial()

  const defaultValues = { title: material.title, description: material.description }

  const form = useForm({
    defaultValues,
    validators: {
      onChange({ value }) {
        if (!value.title.trim()) return t('materials.edit.errors.titleRequired')
        return undefined
      },
    },
    onSubmit: async ({ value }) => {
      const title = value.title.trim()
      const description = value.description.trim()

      // PATCH semantics: an omitted field keeps its value, an explicit null
      // clears it. Only what actually changed is sent, so saving an untouched
      // form can never wipe a description.
      const body: UpdateMaterialRequest = {}
      if (title !== material.title) body.title = title
      if (description !== material.description) body.description = description || null

      if (Object.keys(body).length === 0) {
        onOpenChange(false)
        return
      }

      try {
        await editMutation.mutateAsync({ path: { material_id: material.id }, body })
        onOpenChange(false)
      } catch {
        // Reported by the global error toast.
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen)
        if (!nextOpen) form.reset(defaultValues)
      }}
    >
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('materials.edit.title')}</DialogTitle>
          <DialogDescription>
            {t('materials.edit.description', { fileName: material.fileName })}
          </DialogDescription>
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
            <form.Field name="title">
              {(field) => {
                const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>{t('materials.fields.title')}</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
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
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </Field>
              )}
            </form.Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <DialogClose render={<Button variant="outline" type="button" />}>
              {t('common.cancel')}
            </DialogClose>
            <form.Subscribe selector={(state) => state.values.title}>
              {(title) => (
                <Button type="submit" disabled={!title.trim() || editMutation.isPending}>
                  {editMutation.isPending && <Spinner data-icon="inline-start" />}
                  {t('materials.edit.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
