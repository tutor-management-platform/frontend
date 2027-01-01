import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { LessonSeriesResponse } from '@/shared/api'
import { queryKeys } from '@/shared/api'
import { toLessonSeries } from '@/entities/lesson-series'
import { server } from '@/test/mocks/server'
import { lessonSeriesResponse, UUID } from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { DeleteLessonSeriesDialog } from './delete-lesson-series-dialog'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function captureDelete(status = 204) {
  const sent: (string | null)[] = []
  server.use(
    http.delete('*/api/v1/lessons/series/:seriesId', ({ request, params }) => {
      expect(params.seriesId).toBe(UUID.series)
      sent.push(new URL(request.url).searchParams.get('lessons'))
      return new HttpResponse(null, { status })
    }),
  )
  return sent
}

async function openDialog(overrides: Partial<LessonSeriesResponse> = {}) {
  const queryClient = testQueryClient()
  queryClient.setQueryData(queryKeys.lessons.series, [])
  queryClient.setQueryData(queryKeys.finance.balances, [])
  render(
    <DeleteLessonSeriesDialog
      series={toLessonSeries(lessonSeriesResponse(overrides))}
      name="Past simple"
    />,
    { wrapper: queryWrapper(queryClient) },
  )
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Delete: Past simple' }))
  const dialog = await screen.findByRole('alertdialog', { name: 'Delete this series?' })
  const isInvalidated = () =>
    [queryKeys.lessons.series, queryKeys.finance.balances].map(
      (key) => queryClient.getQueryState(key)?.isInvalidated,
    )
  return { user, dialog, isInvalidated }
}

const submit = () => screen.getByRole('button', { name: 'Delete series' })
const closed = () =>
  waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

beforeEach(() => {
  vi.clearAllMocks()
})

describe('DeleteLessonSeriesDialog', () => {
  it('keeps the lessons unless the tutor decides otherwise', async () => {
    const sent = captureDelete()
    const { user, dialog, isInvalidated } = await openDialog({
      remainingLessons: 35,
      startedLessons: 12,
    })
    expect(dialog).toHaveTextContent('“Past simple”')
    expect(dialog).toHaveTextContent('35 lessons will stay as separate ones.')
    expect(dialog).toHaveTextContent('35 lessons will be deleted, except the ones already charged.')
    expect(dialog).toHaveTextContent('12 lessons that have started stay in any case.')
    expect(screen.getByRole('radio', { name: /^Keep its lessons/ })).toBeChecked()

    await user.click(submit())

    await closed()
    expect(sent).toEqual(['keep'])
    expect(toast.success).toHaveBeenCalledWith('Series deleted')
    expect(isInvalidated()).toEqual([true, true])
  })

  it('deletes the lessons that have not started', async () => {
    const sent = captureDelete()
    const { user, dialog } = await openDialog({ remainingLessons: 1, startedLessons: 0 })
    expect(dialog).toHaveTextContent('1 lesson will be deleted, unless it is already charged.')
    expect(dialog).not.toHaveTextContent('in any case')

    await user.click(screen.getByRole('radio', { name: /^Delete its lessons/ }))
    await user.click(submit())

    await closed()
    expect(sent).toEqual(['delete'])
  })

  it('goes back to keeping the lessons when it is opened again', async () => {
    const { user } = await openDialog()
    await user.click(screen.getByRole('radio', { name: /^Delete its lessons/ }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await closed()

    await user.click(screen.getByRole('button', { name: 'Delete: Past simple' }))

    expect(await screen.findByRole('radio', { name: /^Keep its lessons/ })).toBeChecked()
  })

  it('has nothing to choose for a finished series', async () => {
    const sent = captureDelete()
    const { user, dialog } = await openDialog({ remainingLessons: 0, startedLessons: 41 })
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(dialog).toHaveTextContent('41 lessons that have started stay in any case.')

    await user.click(submit())

    await closed()
    expect(sent).toEqual(['keep'])
  })

  it('stays open with the choice when the delete fails', async () => {
    const sent = captureDelete(500)
    const { user } = await openDialog()
    await user.click(screen.getByRole('radio', { name: /^Delete its lessons/ }))

    await user.click(submit())

    await waitFor(() => expect(toast.error).toHaveBeenCalledOnce())
    await waitFor(() => expect(submit()).toBeEnabled())
    expect(sent).toEqual(['delete'])
    expect(screen.getByRole('radio', { name: /^Delete its lessons/ })).toBeChecked()
  })

  it('closes and refreshes the list for a series that is already gone', async () => {
    captureDelete(404)
    const { user, isInvalidated } = await openDialog()

    await user.click(submit())

    await closed()
    expect(isInvalidated()).toEqual([true, false])
  })
})
