import { rngFrom, freshSeed } from '../src/rng'
test('same seed, same sequence', () => {
  const a = rngFrom('meadow-417'), b = rngFrom('meadow-417')
  expect([a.r(), a.r(), a.range(2, 5)]).toEqual([b.r(), b.r(), b.range(2, 5)])
})
test('freshSeed is word-number', () => expect(freshSeed(() => 0.5)).toMatch(/^[a-z]+-\d{3}$/))
