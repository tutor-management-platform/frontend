import { useState } from 'react'
import { toast } from 'sonner'

interface Downloadable {
  id: string
  name?: string
}

// Asks the API for a short-lived signed link and hands it to the browser.
// `pendingId` lets the row show a spinner while the link is being signed.
export function useSignedDownload<T extends Downloadable>(
  signedUrlOf: (item: T) => Promise<string>,
  failedMessage: string,
) {
  const [pendingId, setPendingId] = useState<string>()

  async function download(item: T) {
    setPendingId(item.id)
    try {
      const link = document.createElement('a')
      link.href = await signedUrlOf(item)
      // Ignored for a cross-origin signed URL, where Content-Disposition decides.
      link.download = item.name ?? ''
      link.rel = 'noopener'
      link.click()
    } catch {
      toast.error(failedMessage)
    } finally {
      setPendingId(undefined)
    }
  }

  return { download, pendingId }
}
