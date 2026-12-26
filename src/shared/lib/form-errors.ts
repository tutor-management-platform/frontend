import type { AnyFormApi } from '@tanstack/react-form'
import { validationErrors } from '@/shared/api'

// Puts the problems of a failed validation on the inputs, which have the same
// names as the fields of the request. An input keeps its problem until it is
// edited. `texts` replaces the message of the backend where the interface has
// its own wording. Returns false when a problem has no input to go to, so the
// caller reports the error in another way.
export function showFieldErrors(
  form: AnyFormApi,
  error: unknown,
  texts: Record<string, string> = {},
): boolean {
  const errors = validationErrors(error)
  const fields: Record<string, { message: string }> = {}
  for (const { field, message } of errors) {
    if (!field || !(field in form.state.values)) return false
    fields[field] = { message: texts[field] ?? message }
  }
  if (errors.length === 0) return false
  form.setErrorMap({ onSubmit: { fields } })
  return true
}
