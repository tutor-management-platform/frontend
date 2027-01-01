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

  it.each([
    ['schedule.repeat.intervalOption', ['Co tydzień', 'Co 3 tygodnie', 'Co 5 tygodni']],
    ['schedule.repeat.success', ['Utworzono 1 lekcję', 'Utworzono 3 lekcje', 'Utworzono 5 lekcji']],
    [
      'schedule.conflicts.title',
      ['1 termin jest już zajęty', '3 terminy są już zajęte', '5 terminów jest już zajętych'],
    ],
    ['schedule.series.remaining', ['Została 1 lekcja', 'Zostały 3 lekcje', 'Zostało 5 lekcji']],
    [
      'schedule.series.started',
      ['Odbyła się 1 lekcja', 'Odbyły się 3 lekcje', 'Odbyło się 5 lekcji'],
    ],
    [
      'workspaces.archive.upcoming',
      [
        '1 nadchodząca lekcja zostanie usunięta. Aktywacja przestrzeni jej nie przywróci.',
        '3 nadchodzące lekcje zostaną usunięte. Aktywacja przestrzeni ich nie przywróci.',
        '5 nadchodzących lekcji zostanie usuniętych. Aktywacja przestrzeni ich nie przywróci.',
      ],
    ],
    [
      'schedule.series.delete.deleteHint',
      [
        '1 lekcja zostanie usunięta, chyba że jest już naliczona.',
        '3 lekcje zostaną usunięte, oprócz już naliczonych.',
        '5 lekcji zostanie usuniętych, oprócz już naliczonych.',
      ],
    ],
  ] as const)('counts %s', (key, expected) => {
    expect([1, 3, 5].map((count) => t(key, { count }))).toEqual(expected)
  })
})
