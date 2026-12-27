import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'

import { toHomework } from '@/entities/homework'
import type { HomeworkAttachmentResponse } from '@/shared/api'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  homeworkFileResponse,
  homeworkLinkResponse,
  homeworkResponse,
  materialResponse,
  materialsPageResponse,
  materialSummaryResponse,
  UUID,
} from '@/test/fixtures'
import { HomeworkAttachmentsSection } from './homework-attachments-section'
import { testQueryClient } from '@/test/query-client'

const LIBRARY_ITEM = homeworkFileResponse({
  id: UUID.material,
  source: 'LIBRARY',
  name: 'Present perfect',
  fileSizeBytes: 24_576,
  attachedAt: '2026-10-04T10:00:00Z',
})
const UPLOAD_KEY = `homeworks/${UUID.homework}/0192f1e2-7a3b-7c4d-8e5f-60718293a4b5.pdf`
const UPLOAD = {
  url: `https://storage.test/${UPLOAD_KEY}?signature=upload`,
  requiredHeaders: { 'Content-Type': 'application/pdf', 'Content-Length': '5' },
  expiresAt: '2026-10-04T10:15:00Z',
}

interface Backend {
  attachments: HomeworkAttachmentResponse[]
  requests: { method: string; path: string; body?: unknown }[]
  uploads: string[]
  confirmedAfterUpload: boolean[]
}

function renderSection(
  attachments: HomeworkAttachmentResponse[] = [],
  { failUpload = false } = {},
) {
  const backend: Backend = { attachments, requests: [], uploads: [], confirmedAfterUpload: [] }
  const record = async (request: Request) => {
    const body = request.method === 'POST' ? await request.clone().json() : undefined
    backend.requests.push({ method: request.method, path: new URL(request.url).pathname, body })
  }

  server.use(
    http.get('*/api/v1/homeworks/:id/attachments', () => dataResponse(backend.attachments)),
    http.post('*/api/v1/homeworks/:id/attachments/uploads', async ({ request }) => {
      await record(request)
      return dataResponse({ key: UPLOAD_KEY, ...UPLOAD }, { status: 201 })
    }),
    http.post('*/api/v1/homeworks/:id/attachments', async ({ request }) => {
      await record(request)
      const body = (await request.json()) as Record<string, string>
      if (body.kind === 'FILE') backend.confirmedAfterUpload.push(backend.uploads.length > 0)
      const attachment =
        body.kind === 'LINK'
          ? homeworkLinkResponse({ url: body.url, name: body.name ?? null })
          : homeworkFileResponse({ name: body.fileName })
      backend.attachments = [...backend.attachments, attachment]
      return dataResponse(attachment, { status: 201 })
    }),
    http.post('*/api/v1/homeworks/:id/materials', async ({ request }) => {
      await record(request)
      backend.attachments = [...backend.attachments, LIBRARY_ITEM]
      return dataResponse(LIBRARY_ITEM, { status: 201 })
    }),
    http.delete('*/api/v1/homeworks/:id/attachments/:attachmentId', async ({ request, params }) => {
      await record(request)
      backend.attachments = backend.attachments.filter((item) => item.id !== params.attachmentId)
      return new HttpResponse(null, { status: 204 })
    }),
    http.get('*/api/v1/materials', () =>
      dataResponse(materialsPageResponse([materialSummaryResponse()])),
    ),
    http.post('*/api/v1/materials', async ({ request }) => {
      await record(request)
      return dataResponse({ material: materialResponse(), upload: UPLOAD }, { status: 201 })
    }),
    http.put(UPLOAD.url, () => {
      backend.uploads.push(UPLOAD.url)
      return failUpload
        ? new HttpResponse(null, { status: 500 })
        : new HttpResponse(null, { status: 200 })
    }),
  )

  const queryClient = testQueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <HomeworkAttachmentsSection homework={toHomework(homeworkResponse())} />
    </QueryClientProvider>,
  )
  return backend
}

function list() {
  return screen.findByRole('list')
}

async function openMenuItem(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: 'Add' }))
  await user.click(await screen.findByRole('menuitem', { name }))
}

const pdf = () => new File(['%PDF%'], 'worksheet.pdf', { type: 'application/pdf' })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('HomeworkAttachmentsSection', () => {
  it('lists files, links and library materials as one list', async () => {
    renderSection([LIBRARY_ITEM, homeworkFileResponse(), homeworkLinkResponse()])

    const rows = within(await list()).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Present perfect'),
      expect.stringContaining('variant-for-ivan.pdf'),
      expect.stringContaining('Walkthrough on YouTube'),
    ])
    expect(within(rows[0]).getByText('From your library')).toBeInTheDocument()
    expect(within(rows[1]).queryByText('From your library')).not.toBeInTheDocument()
    expect(
      within(rows[1]).getByRole('button', { name: 'Download variant-for-ivan.pdf' }),
    ).toBeInTheDocument()
    expect(
      within(rows[2]).getByRole('link', { name: 'Open Walkthrough on YouTube' }),
    ).toHaveAttribute('href', 'https://www.youtube.com/watch?v=abc')
  })

  it('names an unlabelled link by its site', async () => {
    renderSection([homeworkLinkResponse({ name: null })])

    expect(await within(await list()).findByText('www.youtube.com')).toBeInTheDocument()
  })

  it('invites to add something when the homework has nothing attached', async () => {
    renderSection()

    expect(await screen.findByText(/No attachments yet/)).toBeInTheDocument()
  })

  it('adds a link with an optional label', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Add a link')
    const dialog = await screen.findByRole('dialog', { name: 'Add a link' })
    await user.type(within(dialog).getByLabelText('Link'), 'https://example.com/reading')
    await user.type(within(dialog).getByLabelText('Label'), 'Reading')
    await user.click(within(dialog).getByRole('button', { name: 'Add link' }))

    await waitFor(() =>
      expect(backend.requests).toContainEqual({
        method: 'POST',
        path: `/api/v1/homeworks/${UUID.homework}/attachments`,
        body: { kind: 'LINK', url: 'https://example.com/reading', name: 'Reading' },
      }),
    )
    expect(await within(await list()).findByText('Reading')).toBeInTheDocument()
  })

  it('refuses a link that is not a web address', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Add a link')
    const dialog = await screen.findByRole('dialog', { name: 'Add a link' })
    const field = within(dialog).getByLabelText('Link')
    await user.type(field, 'ftp://example.com/file')
    await user.tab()

    expect(await within(dialog).findByText(/starts with http/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Add link' })).toBeDisabled()
    expect(backend.requests).toEqual([])
  })

  it('lists a one-off file once its upload to storage finished', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    await user.upload(within(dialog).getByLabelText('File'), pdf())
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))

    await waitFor(() =>
      expect(backend.requests.map((request) => request.path)).toEqual([
        `/api/v1/homeworks/${UUID.homework}/attachments/uploads`,
        `/api/v1/homeworks/${UUID.homework}/attachments`,
      ]),
    )
    expect(backend.requests[0].body).toEqual({
      fileName: 'worksheet.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 5,
    })
    expect(backend.uploads).toEqual([UPLOAD.url])
    expect(backend.confirmedAfterUpload).toEqual([true])
    expect(backend.requests[1].body).toEqual({
      kind: 'FILE',
      key: UPLOAD_KEY,
      fileName: 'worksheet.pdf',
    })
    expect(await within(await list()).findByText('worksheet.pdf')).toBeInTheDocument()
  })

  it('saves the file to the library first when asked to', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    await user.upload(within(dialog).getByLabelText('File'), pdf())
    await user.click(within(dialog).getByRole('checkbox', { name: 'Save to library' }))
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))

    await waitFor(() =>
      expect(backend.requests.map((request) => request.path)).toEqual([
        '/api/v1/materials',
        `/api/v1/homeworks/${UUID.homework}/materials`,
      ]),
    )
    expect(backend.requests[0].body).toMatchObject({
      title: 'worksheet',
      fileName: 'worksheet.pdf',
    })
    expect(backend.requests[1].body).toEqual({ materialId: UUID.material })
    expect(backend.uploads).toEqual([UPLOAD.url])
  })

  it('does not save the file to the library twice when attaching it is retried', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    const attachAttempts: unknown[] = []
    server.use(
      http.post('*/api/v1/homeworks/:id/materials', async ({ request }) => {
        attachAttempts.push(await request.json())
        if (attachAttempts.length === 1) return new HttpResponse(null, { status: 500 })
        backend.attachments = [...backend.attachments, LIBRARY_ITEM]
        return dataResponse(LIBRARY_ITEM, { status: 201 })
      }),
    )
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    await user.upload(within(dialog).getByLabelText('File'), pdf())
    await user.click(within(dialog).getByRole('checkbox', { name: 'Save to library' }))
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))
    await waitFor(() => expect(attachAttempts).toHaveLength(1))
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Upload' })).toBeEnabled(),
    )

    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(attachAttempts).toEqual([{ materialId: UUID.material }, { materialId: UUID.material }])
    expect(backend.requests.filter((request) => request.path === '/api/v1/materials')).toHaveLength(1)
    expect(backend.uploads).toEqual([UPLOAD.url])
  })

  it('takes a conflict on retry as the material already being attached', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    let attachAttempts = 0
    server.use(
      http.post('*/api/v1/homeworks/:id/materials', () => {
        attachAttempts += 1
        if (attachAttempts === 1) {
          // Attached on the server, but the response never made it back.
          backend.attachments = [...backend.attachments, LIBRARY_ITEM]
          return new HttpResponse(null, { status: 500 })
        }
        return HttpResponse.json({ detail: 'Already attached' }, { status: 409 })
      }),
    )
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    await user.upload(within(dialog).getByLabelText('File'), pdf())
    await user.click(within(dialog).getByRole('checkbox', { name: 'Save to library' }))
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Upload' })).toBeEnabled(),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))

    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(await within(await list()).findByText('Present perfect')).toBeInTheDocument()
  })

  it('attaches nothing when the upload to storage fails', async () => {
    const user = userEvent.setup()
    const backend = renderSection([], { failUpload: true })
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    await user.upload(within(dialog).getByLabelText('File'), pdf())
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))

    await waitFor(() => expect(backend.uploads).toEqual([UPLOAD.url]))
    expect(await screen.findByRole('button', { name: 'Upload' })).toBeEnabled()
    expect(backend.requests.map((request) => request.path)).toEqual([
      `/api/v1/homeworks/${UUID.homework}/attachments/uploads`,
    ])
    expect(screen.getByRole('dialog', { name: 'Upload a file' })).toBeInTheDocument()
  })

  it('keeps the dialog from being cancelled while the file uploads', async () => {
    const user = userEvent.setup()
    renderSection()
    let finishUpload = () => {}
    server.use(
      http.put(UPLOAD.url, async () => {
        await new Promise<void>((resolve) => (finishUpload = resolve))
        return new HttpResponse(null, { status: 200 })
      }),
    )
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    await user.upload(within(dialog).getByLabelText('File'), pdf())
    await user.click(within(dialog).getByRole('button', { name: 'Upload' }))

    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled(),
    )
    finishUpload()
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
  })

  it('lets the same file be chosen again after it was removed', async () => {
    const user = userEvent.setup()
    renderSection()
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'Upload a file')
    const dialog = await screen.findByRole('dialog', { name: 'Upload a file' })
    const input = within(dialog).getByLabelText<HTMLInputElement>('File')
    const file = pdf()
    await user.upload(input, file)
    await user.click(within(dialog).getByRole('button', { name: 'Remove the chosen file' }))

    expect(input.value).toBe('')
    await user.upload(input, file)
    expect(within(dialog).getByText('worksheet.pdf')).toBeInTheDocument()
  })

  it('attaches a material from the library and marks it attached', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'From library')
    const dialog = await screen.findByRole('dialog', { name: 'Attach from library' })
    await user.click(await within(dialog).findByRole('button', { name: 'Attach Present perfect' }))

    await waitFor(() =>
      expect(backend.requests).toContainEqual({
        method: 'POST',
        path: `/api/v1/homeworks/${UUID.homework}/materials`,
        body: { materialId: UUID.material },
      }),
    )
    expect(
      await within(dialog).findByRole('button', { name: 'Present perfect is attached' }),
    ).toBeDisabled()
  })

  it('keeps a just attached material from being attached again before the list refetches', async () => {
    const user = userEvent.setup()
    const backend = renderSection()
    // The attachments never come back with the new material, as if the
    // refetch were still on its way.
    server.use(http.get('*/api/v1/homeworks/:id/attachments', () => dataResponse([])))
    await screen.findByText(/No attachments yet/)

    await openMenuItem(user, 'From library')
    const dialog = await screen.findByRole('dialog', { name: 'Attach from library' })
    await user.click(await within(dialog).findByRole('button', { name: 'Attach Present perfect' }))

    expect(
      await within(dialog).findByRole('button', { name: 'Present perfect is attached' }),
    ).toBeDisabled()
    const attaches = backend.requests.filter((request) => request.path.endsWith('/materials'))
    expect(attaches).toHaveLength(1)
  })

  it('tells that a library material stays in the library when removed', async () => {
    const user = userEvent.setup()
    const backend = renderSection([LIBRARY_ITEM])

    await user.click(
      await within(await list()).findByRole('button', { name: 'Remove Present perfect' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Remove attachment' })
    expect(within(dialog).getByText(/stays in your library/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }))

    await waitFor(() =>
      expect(backend.requests).toContainEqual({
        method: 'DELETE',
        path: `/api/v1/homeworks/${UUID.homework}/attachments/${UUID.material}`,
        body: undefined,
      }),
    )
    expect(await screen.findByText(/No attachments yet/)).toBeInTheDocument()
  })

  it('warns that a one-off file is deleted for good', async () => {
    const user = userEvent.setup()
    renderSection([homeworkFileResponse()])

    await user.click(
      await within(await list()).findByRole('button', { name: 'Remove variant-for-ivan.pdf' }),
    )

    expect(await screen.findByText(/deleted for good/)).toBeInTheDocument()
  })

  it('hands the signed link of a file to the browser to download', async () => {
    const user = userEvent.setup()
    const signedUrl = `https://storage.test/${UUID.homeworkFile}.pdf?signature=download`
    renderSection([homeworkFileResponse()])
    server.use(
      http.get('*/api/v1/homeworks/:id/attachments/:attachmentId/download-url', ({ params }) =>
        params.attachmentId === UUID.homeworkFile
          ? dataResponse({ url: signedUrl })
          : new HttpResponse(null, { status: 404 }),
      ),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.href).toBe(signedUrl)
      expect(this.download).toBe('variant-for-ivan.pdf')
      expect(this.rel).toBe('noopener')
    })

    await user.click(
      await within(await list()).findByRole('button', { name: 'Download variant-for-ivan.pdf' }),
    )

    await waitFor(() => expect(click).toHaveBeenCalledOnce())
  })

  it('does not navigate when the download link cannot be signed', async () => {
    const user = userEvent.setup()
    renderSection([homeworkFileResponse()])
    server.use(
      http.get(
        '*/api/v1/homeworks/:id/attachments/:attachmentId/download-url',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const button = await within(await list()).findByRole('button', {
      name: 'Download variant-for-ivan.pdf',
    })
    await user.click(button)

    await waitFor(() => expect(button).toBeEnabled())
    expect(click).not.toHaveBeenCalled()
  })
})
