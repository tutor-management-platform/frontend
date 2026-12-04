import { initialsOf } from './initials'

describe('initialsOf', () => {
  it.each([
    ['John Doe', 'JD'],
    ['ada lovelace byron', 'AL'],
    ['Cher', 'C'],
    [' John  Doe ', 'JD'],
  ])('turns %s into %s', (name, initials) => {
    expect(initialsOf(name)).toBe(initials)
  })
})
