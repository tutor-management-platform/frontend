import { z } from 'zod'
import type { TFunction } from 'i18next'

// Frontend-owned currency set: the backend contract types `currency` as a free
// string (no enum in the OpenAPI spec), so this list is the single source of
// truth for what the create/edit forms offer. Lives in the entity — below both
// the create and edit features — so the two forms can never drift apart.
export const CURRENCIES = ['EUR', 'USD', 'UAH', 'PLN', 'GBP'] as const

export type Currency = (typeof CURRENCIES)[number]

// Shared form contract for creating and editing a workspace. Price is a string
// here (it comes from an <input>) and is converted on submit. The generated
// request schema is all-optional (backend bean validation isn't in the spec),
// so the form owns the stricter rules.
export function workspaceFormSchema(t: TFunction) {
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
    // Free string, not `z.enum(CURRENCIES)`: the backend accepts any ISO code,
    // and the edit form must be able to carry a workspace's existing currency
    // even if it isn't in the frontend's offered list — otherwise editing an
    // unrelated field would silently reset it. The <select> still limits new
    // choices to CURRENCIES.
    currency: z.string().min(1),
  })
}

export type WorkspaceFormValues = z.infer<ReturnType<typeof workspaceFormSchema>>
