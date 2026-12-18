import { navItemsFor } from './nav'

describe('navItemsFor', () => {
  it('gives a student only the screens built for them', () => {
    expect(navItemsFor('STUDENT').map((item) => item.key)).toEqual(['homeworks'])
  })

  it('gives a tutor every section', () => {
    expect(navItemsFor('TUTOR').map((item) => item.key)).toEqual([
      'overview',
      'workspaces',
      'students',
      'homeworks',
      'schedule',
      'materials',
      'finances',
    ])
  })

  it('shows nothing before the session is known', () => {
    expect(navItemsFor(undefined)).toEqual([])
  })
})
