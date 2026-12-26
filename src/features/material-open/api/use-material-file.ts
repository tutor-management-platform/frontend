import { useState } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { fetchAsObjectUrl, getMaterialDownloadUrl } from '@/shared/api'
import type { Material } from '@/entities/material'

const OBJECT_URL_TTL_MS = 60_000

async function signedUrlFor(materialId: string): Promise<string> {
  const {
    data: { data },
  } = await getMaterialDownloadUrl({
    path: { material_id: materialId },
    throwOnError: true,
  })
  return data.url
}

export function useMaterialFile() {
  const { t } = useTranslation()
  const [pendingId, setPendingId] = useState<string>()

  async function open(material: Material) {
    const tab = window.open('', '_blank')

    setPendingId(material.id)
    try {
      const objectUrl = await fetchAsObjectUrl(await signedUrlFor(material.id), material.mimeType)

      if (!tab) {
        toast.error(t('materials.open.blocked'))
        URL.revokeObjectURL(objectUrl)
        return
      }

      tab.location.href = objectUrl
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), OBJECT_URL_TTL_MS)
    } catch {
      tab?.close()
      toast.error(t('materials.open.failed'))
    } finally {
      setPendingId(undefined)
    }
  }

  async function download(material: Material) {
    setPendingId(material.id)
    try {
      const link = document.createElement('a')
      link.href = await signedUrlFor(material.id)
      link.rel = 'noopener'
      link.click()
    } catch {
      toast.error(t('materials.download.failed'))
    } finally {
      setPendingId(undefined)
    }
  }

  return { open, download, pendingId }
}
