import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toLesson } from '@/entities/lesson'
import { http } from 'msw'
import { lessonResponse, lessonSummaryResponse } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { HOUR_PX, TimeGrid } from './time-grid'

const DAY = '2026-09-01'
const yAt = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return ((hours * 60 + minutes) / 60) * HOUR_PX
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    top: 0,
    bottom: 24 * HOUR_PX,
    left: 0,
    right: 700,
    width: 700,
    height: 24 * HOUR_PX,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  })
  HTMLElement.prototype.setPointerCapture = vi.fn()
  server.use(http.get('*/api/v1/lessons/:lessonId', () => dataResponse(lessonResponse())))
})

afterEach(() => vi.restoreAllMocks())

function renderGrid(lessons = [toLesson(lessonSummaryResponse({ title: 'Past simple' }))]) {
  const handlers = {
    onSlotClick: vi.fn(),
    onSlotDrag: vi.fn(),
    onDraftStretch: vi.fn(),
    onDraftRelease: vi.fn(),
    onLessonOpen: vi.fn(),
  }
  render(
    <TimeGrid
      days={[DAY]}
      lessons={lessons}
      timezone="UTC"
      locale="en"
      todayKey="2026-01-01"
      workspaceNames={new Map()}
      {...handlers}
    />,
    { wrapper: queryWrapper(testQueryClient()) },
  )
  return handlers
}

const slot = () => screen.getByRole('button', { name: 'Add lesson' })

describe('TimeGrid', () => {
  it('opens a new lesson at the 15-minute slot that was pressed', async () => {
    const { onSlotClick, onSlotDrag } = renderGrid()

    fireEvent.pointerDown(slot(), { button: 0, clientY: yAt('10:07') })
    fireEvent.pointerUp(slot(), { button: 0, clientY: yAt('10:07') })

    await waitFor(() => expect(onSlotClick).toHaveBeenCalledWith(DAY, '10:00'))
    expect(onSlotDrag).not.toHaveBeenCalled()
  })

  it('stretches a new lesson down from the pressed slot in 15-minute steps', () => {
    const { onSlotClick, onSlotDrag, onDraftStretch, onDraftRelease } = renderGrid()

    fireEvent.pointerDown(slot(), { button: 0, clientY: yAt('10:00') })
    fireEvent.pointerMove(slot(), { clientY: yAt('10:40') })
    fireEvent.pointerMove(slot(), { clientY: yAt('11:20') })
    fireEvent.pointerUp(slot(), { clientY: yAt('11:20') })

    expect(onSlotDrag).toHaveBeenCalledWith(DAY, '10:00', 45)
    expect(onDraftStretch).toHaveBeenLastCalledWith('10:00', 90)
    expect(onDraftRelease).toHaveBeenCalledOnce()
    expect(onSlotClick).not.toHaveBeenCalled()
  })

  it('stretches a new lesson up when the pointer is pulled above the press', () => {
    const { onSlotDrag } = renderGrid()

    fireEvent.pointerDown(slot(), { button: 0, clientY: yAt('10:00') })
    fireEvent.pointerMove(slot(), { clientY: yAt('09:10') })

    expect(onSlotDrag).toHaveBeenCalledWith(DAY, '09:00', 75)
  })

  it('ignores a touch press so the grid can scroll', () => {
    const { onSlotDrag } = renderGrid()

    fireEvent.pointerDown(slot(), { button: 0, pointerType: 'touch', clientY: yAt('10:00') })
    fireEvent.pointerMove(slot(), { pointerType: 'touch', clientY: yAt('12:00') })

    expect(onSlotDrag).not.toHaveBeenCalled()
  })

  it('opens a lesson that is clicked', async () => {
    const { onLessonOpen } = renderGrid()

    await userEvent.click(screen.getByRole('button', { name: /Past simple/ }))

    expect(onLessonOpen).toHaveBeenCalledWith(expect.objectContaining({ title: 'Past simple' }))
  })
})
