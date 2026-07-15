import { z } from 'zod'
import type { TFunction } from 'i18next'

export const CURRENCIES = ['EUR', 'USD', 'UAH', 'PLN', 'GBP'] as const

// The generated zCreateWorkspaceRequest is all-optional (backend bean
// validation isn't reflected in the spec), so the form owns a stricter schema.
// Price is a string here — it comes from an <input>; converted on submit.
export function createWorkspaceFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, t('workspaces.create.errors.nameRequired'))
      .max(255, t('workspaces.create.errors.nameMax')),
    description: z.string().trim().max(2000, t('workspaces.create.errors.descriptionMax')),
    lessonPrice: z
      .string()
      .trim()
      .refine((value) => value === '' || (Number.isFinite(Number(value)) && Number(value) > 0), {
        message: t('workspaces.create.errors.priceInvalid'),
      }),
    currency: z.enum(CURRENCIES),
  })
}

export type CreateWorkspaceFormValues = z.infer<ReturnType<typeof createWorkspaceFormSchema>>
