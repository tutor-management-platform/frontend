import { toast } from 'sonner'
import { queryKeys } from '@/shared/api'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { materialResponse } from '@/test/fixtures'
import { useUploadMaterial } from './mutations'
import { queryWrapper, testQueryClient } from '@/test/query-client'

const UPLOAD_URL = 'https://storage.test/materials/tutor/present-perfect.pdf?signature=upload'

function renderUploadHook() {
  const queryClient = testQueryClient()

  const Wrapper = queryWrapper(queryClient)

  return { queryClient, ...renderHook(() => useUploadMaterial(), { wrapper: Wrapper }) }
}

describe('useUploadMaterial', () => {
  it('reserves a row, then sends the bytes to the signed URL', async () => {
    let created: Record<string, unknown> | undefined
    let uploadedContentType: string | null = null
    let uploadedUrl = ''

    server.use(
      http.post('*/api/v1/materials', async ({ request }) => {
        created = (await request.json()) as Record<string, unknown>
        return dataResponse(
          {
            material: materialResponse(),
            upload: {
              url: UPLOAD_URL,
              requiredHeaders: { 'Content-Type': 'application/pdf', 'Content-Length': '5' },
              expiresAt: '2026-09-01T10:15:00Z',
            },
          },
          { status: 201 },
        )
      }),
      http.put(UPLOAD_URL, ({ request }) => {
        uploadedContentType = request.headers.get('content-type')
        uploadedUrl = request.url
        return new HttpResponse(null, { status: 200 })
      }),
    )

    const { result } = renderUploadHook()

    const file = new File(['%PDF%'], 'present-perfect.pdf', { type: 'application/pdf' })
    const material = await result.current.mutateAsync({
      file,
      title: 'Present perfect',
      description: 'Bring the workbook',
    })

    expect(created).toEqual({
      title: 'Present perfect',
      description: 'Bring the workbook',
      fileName: 'present-perfect.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 5,
      categoryId: undefined,
    })
    expect(uploadedUrl).toBe(UPLOAD_URL)
    expect(uploadedContentType).toBe('application/pdf')
    expect(material.title).toBe('Present perfect')
  })

  it('falls back to a generic type for a file the browser cannot name', async () => {
    let created: Record<string, unknown> | undefined

    server.use(
      http.post('*/api/v1/materials', async ({ request }) => {
        created = (await request.json()) as Record<string, unknown>
        return dataResponse(
          {
            material: materialResponse(),
            upload: {
              url: UPLOAD_URL,
              requiredHeaders: { 'Content-Type': 'application/octet-stream' },
              expiresAt: '2026-09-01T10:15:00Z',
            },
          },
          { status: 201 },
        )
      }),
      http.put(UPLOAD_URL, () => new HttpResponse(null, { status: 200 })),
    )

    const { result } = renderUploadHook()
    await result.current.mutateAsync({
      file: new File(['x'], 'notes', { type: '' }),
      title: 'Notes',
    })

    expect(created?.mimeType).toBe('application/octet-stream')
  })

  it('neither announces nor refreshes the library when the storage upload fails', async () => {
    const success = vi.spyOn(toast, 'success').mockImplementation(() => 'id')
    server.use(
      http.post('*/api/v1/materials', () =>
        dataResponse(
          {
            material: materialResponse(),
            upload: {
              url: UPLOAD_URL,
              requiredHeaders: { 'Content-Type': 'application/pdf' },
              expiresAt: '2026-09-01T10:15:00Z',
            },
          },
          { status: 201 },
        ),
      ),
      http.put(UPLOAD_URL, () => new HttpResponse(null, { status: 403 })),
    )

    const { result, queryClient } = renderUploadHook()
    queryClient.setQueryData(queryKeys.materials.all, [])

    await expect(
      result.current.mutateAsync({
        file: new File(['%PDF%'], 'present-perfect.pdf', { type: 'application/pdf' }),
        title: 'Present perfect',
      }),
    ).rejects.toThrow()

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(success).not.toHaveBeenCalled()
    expect(queryClient.getQueryState(queryKeys.materials.all)?.isInvalidated).toBe(false)
  })
})
