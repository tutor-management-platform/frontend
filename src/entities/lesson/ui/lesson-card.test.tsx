import { render, screen } from '@testing-library/react'
import type { LessonSummaryResponse } from '@/shared/api'
import { lessonSummaryResponse } from '@/test/fixtures'
import { toLesson } from '../model/mapper'
import { LessonCard } from './lesson-card'

function renderCard(overrides: Partial<LessonSummaryResponse>, variant: 'block' | 'row' = 'block') {
  render(
    <LessonCard
      lesson={toLesson(lessonSummaryResponse({ title: 'Past simple', ...overrides }))}
      timezone="Europe/Warsaw"
      locale="en"
      variant={variant}
      onOpen={vi.fn()}
    />,
  )
}

describe('LessonCard', () => {
  it.each(['block', 'row'] as const)('announces a cancelled lesson (%s)', (variant) => {
    renderCard({ status: 'CANCELLED' }, variant)

    expect(screen.getByRole('button', { name: /Past simple, Cancelled/ })).toBeInTheDocument()
    expect(screen.getByText('Past simple')).toHaveClass('line-through')
  })

  it('keeps an ordinary lesson plain', () => {
    renderCard({ status: 'COMPLETED' })

    expect(screen.queryByText(/Cancelled/)).toBeNull()
    expect(screen.getByText('Past simple')).not.toHaveClass('line-through')
  })
})
