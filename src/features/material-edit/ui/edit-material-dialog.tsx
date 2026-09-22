import { useForm } from '@tanstack/react-form'
import { useTranslation } from 'react-i18next'

import type { Material } from '@/entities/material'
import { CategoryDot, useMaterialCategories } from '@/entities/material-category'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from '@/shared/ui'
import { useEditMaterial } from '../api/mutations'

const NO_CATEGORY = 'NONE'

interface EditMaterialDialogProps {
  material: Material
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditMaterialDialog({ material, open, onOpenChange }: EditMaterialDialogProps) {
  const { t } = useTranslation()
  const editMutation = useEditMaterial()
  const categoriesQuery = useMaterialCategories()

  const defaultValues = {
    title: material.title,
    description: material.description,
    categoryId: material.categoryId ?? NO_CATEGORY,
  }

  const form = useForm({
    defaultValues,
    validators: {
      onChange({ value }) {
        if (!value.title.trim()) return t('materials.edit.errors.titleRequired')
        return undefined
      },
    },
    onSubmit: ({ value }) => {
      const title = value.title.trim()
      const description = value.description.trim()

      const categoryId = value.categoryId === NO_CATEGORY ? null : value.categoryId

      const body: UpdateMaterialRequest = {}
      if (title !== material.title) body.title = title
      if (description !== material.description) body.description = description || null
      if (categoryId !== (material.categoryId ?? null)) body.categoryId = categoryId

      if (Object.keys(body).length === 0) {
        onOpenChange(false)
        return
      }

      editMutation.mutate(
        { path: { material_id: material.id }, body },
        { onSuccess: () => onOpenChange(false) },
      )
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
            {categoriesQuery.data && categoriesQuery.data.length > 0 && (
              <form.Field name="categoryId">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>
                      {t('materials.fields.category')}
                    </FieldLabel>
                    <Select
                      value={field.state.value}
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
