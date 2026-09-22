import { useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon, FolderCogIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react'

import type { MaterialCategory, MaterialCategoryColor } from '@/entities/material-category'
import { categoryDotClass, useMaterialCategories } from '@/entities/material-category'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Input,
  Skeleton,
  Spinner,
} from '@/shared/ui'
import {
  useCreateMaterialCategory,
  useDeleteMaterialCategory,
  useRenameMaterialCategory,
} from '../api/mutations'
import { CategoryColorPicker } from './category-color-picker'

interface ManageCategoriesDialogProps {
  children?: ReactNode
}

export function ManageCategoriesDialog({ children }: ManageCategoriesDialogProps) {
  const { t } = useTranslation()

  const [open, setOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState<MaterialCategoryColor>('SLATE')
  const [renamingId, setRenamingId] = useState<string>()
  const [renamedName, setRenamedName] = useState('')
  const [renamedColor, setRenamedColor] = useState<MaterialCategoryColor>('SLATE')
  const [deletingId, setDeletingId] = useState<string>()
  const renameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    renameInputRef.current?.focus()
  }, [renamingId])

  const categoriesQuery = useMaterialCategories()
  const createMutation = useCreateMaterialCategory()
  const renameMutation = useRenameMaterialCategory()
  const deleteMutation = useDeleteMaterialCategory()

  function reset() {
    setNewName('')
    setNewColor('SLATE')
    setRenamingId(undefined)
    setRenamedName('')
    setDeletingId(undefined)
  }

  function startRenaming(category: MaterialCategory) {
    setDeletingId(undefined)
    setRenamingId(category.id)
    setRenamedName(category.name)
    setRenamedColor(category.color)
  }

  function create() {
    const name = newName.trim()
    if (!name) return

    createMutation.mutate(
      { name, color: newColor },
      {
        onSuccess: () => {
          setNewName('')
          setNewColor('SLATE')
        },
      },
    )
  }

  function rename(id: string) {
    const name = renamedName.trim()
    if (!name) return

    renameMutation.mutate(
      { id, name, color: renamedColor },
      { onSuccess: () => setRenamingId(undefined) },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) reset()
      }}
    >
      <DialogTrigger
        render={
          (children || (
            <Button variant="outline" size="sm">
              <FolderCogIcon data-icon="inline-start" />
              {t('materials.categories.trigger')}
            </Button>
          )) as ReactElement
        }
      />
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{t('materials.categories.title')}</DialogTitle>
          <DialogDescription>{t('materials.categories.description')}</DialogDescription>
        </DialogHeader>

        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1">
          {categoriesQuery.isPending &&
            Array.from({ length: 3 }).map((_, index) => (
              // eslint-disable-next-line @eslint-react/no-array-index-key
              <Skeleton key={`category-skeleton-${index}`} className="h-11 w-full rounded-xl" />
            ))}

          {categoriesQuery.isSuccess && categoriesQuery.data.length === 0 && (
            <p className="rounded-xl bg-muted/40 px-3 py-4 text-center text-sm text-muted-foreground">
              {t('materials.categories.empty')}
            </p>
          )}

          {categoriesQuery.data?.map((category) => (
            <div
              key={category.id}
              className={cn(
                'rounded-xl bg-muted/40 px-3',
                renamingId === category.id
                  ? 'flex flex-col gap-2 py-2'
                  : 'flex items-center gap-2 py-1.5',
              )}
            >
              {renamingId === category.id ? (
                <>
                  <div className="flex items-center gap-2">
                    <Input
                      ref={renameInputRef}
                      aria-label={t('materials.categories.fields.name')}
                      value={renamedName}
                      onChange={(event) => setRenamedName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') rename(category.id)
                        if (event.key === 'Escape') setRenamingId(undefined)
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={t('materials.categories.save')}
                      disabled={!renamedName.trim() || renameMutation.isPending}
                      onClick={() => rename(category.id)}
                    >
                      {renameMutation.isPending ? <Spinner /> : <CheckIcon />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={t('materials.categories.cancel')}
                      onClick={() => setRenamingId(undefined)}
                    >
                      <XIcon />
                    </Button>
                  </div>
                  <CategoryColorPicker
                    value={renamedColor}
                    label={t('materials.categories.colorFor', { name: category.name })}
                    disabled={renameMutation.isPending}
                    onChange={setRenamedColor}
                  />
                </>
              ) : deletingId === category.id ? (
                <>
                  <p className="min-w-0 flex-1 text-sm break-words text-muted-foreground">
                    {t('materials.categories.delete.confirm', { name: category.name })}
                  </p>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={deleteMutation.isPending}
                    onClick={() =>
                      deleteMutation.mutate(category.id, {
                        onSuccess: () => setDeletingId(undefined),
                      })
                    }
                  >
                    {deleteMutation.isPending && <Spinner data-icon="inline-start" />}
                    {t('materials.categories.delete.submit')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeletingId(undefined)}>
                    {t('materials.categories.cancel')}
                  </Button>
                </>
              ) : (
                <>
                  <span
                    aria-hidden
                    className={cn('size-2.5 shrink-0 rounded-full', categoryDotClass(category.color))}
                  />
                  <span
                    className="min-w-0 flex-1 truncate text-sm font-medium"
                    title={category.name}
                  >
                    {category.name}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label={t('materials.categories.actions.rename', { name: category.name })}
                    onClick={() => startRenaming(category)}
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t('materials.categories.actions.delete', { name: category.name })}
                    onClick={() => {
                      setRenamingId(undefined)
                      setDeletingId(category.id)
                    }}
                  >
                    <Trash2Icon />
                  </Button>
                </>
              )}
            </div>
          ))}
        </div>

        <DialogFooter className="mt-2 sm:flex-col sm:items-stretch">
          <Field>
            <FieldLabel htmlFor="new-category">
              {t('materials.categories.fields.newName')}
            </FieldLabel>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Input
                  id="new-category"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') create()
                  }}
                />
                <Button disabled={!newName.trim() || createMutation.isPending} onClick={create}>
                  {createMutation.isPending ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <PlusIcon data-icon="inline-start" />
                  )}
                  {t('materials.categories.add')}
                </Button>
              </div>
              <CategoryColorPicker
                value={newColor}
                label={t('materials.categories.colorNew')}
                disabled={createMutation.isPending}
                onChange={setNewColor}
              />
            </div>
          </Field>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
