import { act, renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'
import { toMaterial } from '@/entities/material'
import { materialResponse } from '@/test/fixtures'
import { useMaterialFile } from './use-material-file'

const SIGNED_URL = 'https://storage.test/materials/tutor/present-perfect.pdf?signature=download'
const OBJECT_URL = 'blob:http://localhost/object-1'

const material = toMaterial(materialResponse())

function stubTab() {
  const tab = { location: { href: '' }, close: vi.fn() }
  vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
  return tab
}

const objectUrlApi = {
  createObjectURL: URL.createObjectURL,
  revokeObjectURL: URL.revokeObjectURL,
}

beforeEach(() => {
  Object.assign(URL, {
    createObjectURL: vi.fn(() => OBJECT_URL),
    revokeObjectURL: vi.fn(),
  })
})

afterEach(() => {
  Object.assign(URL, objectUrlApi)
  vi.restoreAllMocks()
})

describe('useMaterialFile.open', () => {
  it('shows the file in a tab opened straight from the click', async () => {
    server.use(
      http.get('*/api/materials/:id/download-url', () => HttpResponse.json({ url: SIGNED_URL })),
      http.get(SIGNED_URL, () => HttpResponse.text('%PDF%')),
    )
    const tab = stubTab()

    const { result } = renderHook(() => useMaterialFile())
    await act(() => result.current.open(material))

    expect(window.open).toHaveBeenCalledWith('', '_blank')
    expect(tab.location.href).toBe(OBJECT_URL)
    expect(tab.close).not.toHaveBeenCalled()
  })

  it('re-wraps the bytes in the real MIME type so the tab renders them', async () => {
    server.use(
      http.get('*/api/materials/:id/download-url', () => HttpResponse.json({ url: SIGNED_URL })),
      http.get(SIGNED_URL, () => HttpResponse.text('%PDF%')),
    )
    stubTab()

    const { result } = renderHook(() => useMaterialFile())
    await act(() => result.current.open(material))

    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob
    expect(blob.type).toBe('application/pdf')
  })

  it('closes the blank tab when the file cannot be fetched', async () => {
    server.use(
      http.get('*/api/materials/:id/download-url', () => new HttpResponse(null, { status: 500 })),
    )
    const tab = stubTab()

    const { result } = renderHook(() => useMaterialFile())
    await act(() => result.current.open(material))

    expect(tab.close).toHaveBeenCalled()
    expect(tab.location.href).toBe('')
  })

  it('reports the file as busy only while it is being fetched', async () => {
    server.use(
      http.get('*/api/materials/:id/download-url', () => HttpResponse.json({ url: SIGNED_URL })),
      http.get(SIGNED_URL, () => HttpResponse.text('%PDF%')),
    )
    stubTab()

    const { result } = renderHook(() => useMaterialFile())
    expect(result.current.pendingId).toBeUndefined()

    await act(() => result.current.open(material))

    await waitFor(() => expect(result.current.pendingId).toBeUndefined())
  })
})

describe('useMaterialFile.download', () => {
  it('hands the signed link to the browser', async () => {
    server.use(
      http.get('*/api/materials/:id/download-url', () => HttpResponse.json({ url: SIGNED_URL })),
    )
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.href).toBe(SIGNED_URL)
        expect(this.rel).toBe('noopener')
      })

    const { result } = renderHook(() => useMaterialFile())
    await act(() => result.current.download(material))

    expect(click).toHaveBeenCalledOnce()
  })

  it('does not navigate when the link cannot be signed', async () => {
    server.use(
      http.get('*/api/materials/:id/download-url', () => new HttpResponse(null, { status: 500 })),
    )
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const { result } = renderHook(() => useMaterialFile())
    await act(() => result.current.download(material))

    expect(click).not.toHaveBeenCalled()
  })
})
