import axios from 'axios'

// Presigned S3 URLs carry their own auth in the query string and are signed for
// an exact set of headers. They must NOT go through `apiClient`: its baseURL,
// credentials and JSON Content-Type would break the signature. A bare axios
// call is the only place in the app allowed to bypass `apiClient`, and it lives
// here so features never reach for axios themselves.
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
    // The backend signs Content-Type and Content-Length; the browser sets the
    // latter itself, so only what the ticket lists is forwarded.
    headers: { 'Content-Type': headers['Content-Type'] ?? file.type },
    signal,
    onUploadProgress: (event) => {
      if (!onProgress) return
      const total = event.total ?? file.size
      onProgress(total > 0 ? Math.round((event.loaded / total) * 100) : 0)
    },
  })
}

// Download URLs are signed with `Content-Disposition: attachment`, so pointing a
// tab at one downloads the file. Reading the bytes and re-wrapping them in a
// blob of the real MIME type is what lets a PDF, image or video open inline.
export async function fetchAsObjectUrl(url: string, mimeType: string): Promise<string> {
  const { data } = await storageClient.get<Blob>(url, { responseType: 'blob' })
  return URL.createObjectURL(new Blob([data], { type: mimeType }))
}
