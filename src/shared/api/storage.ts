import axios from 'axios'

const storageClient = axios.create({ withCredentials: false })

interface UploadOptions {
  url: string
  file: File
  headers: Record<string, string>
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}

export async function uploadToPresignedUrl({
  url,
  file,
  headers,
  onProgress,
  signal,
}: UploadOptions): Promise<void> {
  await storageClient.put(url, file, {
    headers: { 'Content-Type': headers['Content-Type'] ?? file.type },
    signal,
    onUploadProgress: (event) => {
      if (!onProgress) return
      const total = event.total ?? file.size
      onProgress(total > 0 ? Math.round((event.loaded / total) * 100) : 0)
    },
  })
}

export async function fetchAsObjectUrl(url: string, mimeType: string): Promise<string> {
  const { data } = await storageClient.get<ArrayBuffer>(url, { responseType: 'arraybuffer' })
  return URL.createObjectURL(new Blob([data], { type: mimeType }))
}
