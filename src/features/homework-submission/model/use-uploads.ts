import { useState } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { useUploadSubmissionFile } from '../api/mutations'

const MAX_FILE_NAME_LENGTH = 255

export interface PendingUpload {
  id: string
  file: File
  progress: number
  failed: boolean
}

// Files still on their way to storage. A failed one stays in the list with its
// File in hand, so a retry needs no new pick and the typed answer is untouched.
export function useSubmissionUploads(homeworkId: string) {
  const { t } = useTranslation()
  const uploadMutation = useUploadSubmissionFile(homeworkId)
  const [uploads, setUploads] = useState<PendingUpload[]>([])

  const patch = (id: string, change: Partial<PendingUpload>) =>
    setUploads((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)))

  async function run(item: PendingUpload) {
    patch(item.id, { progress: 0, failed: false })
    try {
      await uploadMutation.mutateAsync({
        file: item.file,
        onProgress: (progress) => patch(item.id, { progress }),
      })
      setUploads((list) => list.filter((candidate) => candidate.id !== item.id))
    } catch {
      patch(item.id, { failed: true })
    }
  }

  // A file the API would refuse every time never gets a retry button: it is
  // turned away up front with the reason.
  function accepts(file: File): boolean {
    if (file.size === 0) {
      toast.error(t('submission.upload.empty', { name: file.name }))
      return false
    }
    if (file.name.length > MAX_FILE_NAME_LENGTH) {
      toast.error(t('submission.upload.nameTooLong', { max: MAX_FILE_NAME_LENGTH }))
      return false
    }
    return true
  }

  function add(files: readonly File[]) {
    const items = files
      .filter(accepts)
      .map((file) => ({ id: crypto.randomUUID(), file, progress: 0, failed: false }))
    setUploads((list) => [...list, ...items])
    for (const item of items) void run(item)
  }

  function retry(item: PendingUpload) {
    void run(item)
  }

  function dismiss(item: PendingUpload) {
    setUploads((list) => list.filter((candidate) => candidate.id !== item.id))
  }

  const isUploading = uploads.some((item) => !item.failed)

  return { uploads, add, retry, dismiss, isUploading }
}
