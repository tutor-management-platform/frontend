import { i18n } from '@/app/i18n'

describe('Polish plurals', () => {
  const t = i18n.getFixedT('pl')

  it.each([
    [1, '1 zadanie'],
    [3, '3 zadania'],
    [5, '5 zadań'],
    [22, '22 zadania'],
    [25, '25 zadań'],
  ])('counts %i homework as "%s"', (count, expected) => {
    expect(t('homeworks.header.count', { count })).toBe(expected)
  })

  it('counts files the same way', () => {
    expect([1, 2, 12].map((count) => t('materials.header.count', { count }))).toEqual([
      '1 plik',
      '2 pliki',
      '12 plików',
    ])
  })

  it('counts the students of a workspace', () => {
    expect([1, 3, 5].map((count) => t('workspaceMembers.count', { count }))).toEqual([
      '1 uczeń',
      '3 uczniowie',
      '5 uczniów',
    ])
  })
})
