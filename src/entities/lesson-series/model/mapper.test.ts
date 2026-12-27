import { UUID, lessonSeriesResponse } from '@/test/fixtures'
import { toLessonSeries } from './mapper'

describe('toLessonSeries', () => {
  it('leaves out what is not set and cuts the seconds of the start', () => {
    expect(toLessonSeries(lessonSeriesResponse({ nextLessonStart: null }))).toEqual({
      id: UUID.series,
      durationMinutes: 60,
      weekdays: ['TU', 'TH'],
      intervalWeeks: 1,
      startTime: '18:00',
      timezone: 'Europe/Warsaw',
      firstDate: '2026-09-01',
      endDate: '2026-12-29',
      startedLessons: 0,
      remainingLessons: 35,
    })
  })

  it('keeps the details and reads the price as a number', () => {
    expect(
      toLessonSeries(
        lessonSeriesResponse({
          workspaceId: UUID.workspace,
          title: 'Past simple',
          description: 'Bring the workbook',
          meetingUrl: 'https://meet.example.com/abc',
          price: '25.50',
          currency: 'EUR',
        }),
      ),
    ).toMatchObject({
      workspaceId: UUID.workspace,
      title: 'Past simple',
      description: 'Bring the workbook',
      meetingUrl: 'https://meet.example.com/abc',
      price: 25.5,
      currency: 'EUR',
      nextLessonStart: '2026-09-01T16:00:00Z',
    })
  })
})
