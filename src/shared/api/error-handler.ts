import { isAxiosError } from 'axios'
import { toast } from 'sonner'

const FALLBACK_MESSAGE = 'An unexpected error occurred'

export function handleApiError(error: unknown): void {
  if (!isAxiosError(error)) {
    toast.error(FALLBACK_MESSAGE)
    return
  }

  if (error.code === 'ERR_CANCELED') return

  const data = error.response?.data as { message?: string } | undefined
  const message = data?.message ?? error.message ?? FALLBACK_MESSAGE

  toast.error(message)
}
