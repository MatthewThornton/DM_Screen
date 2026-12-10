import { expect, test } from 'vitest'
import { addDie, formatExpression, MAX_PER_DIE, poolNotations, poolSize, removeDie, rollPool, totalOf, type Pool } from './dicePool'

test('clicking a die three times makes 3dN; mixed dice stay in die order', () => {
  let pool: Pool = {}
  pool = addDie(pool, 4)
  pool = addDie(pool, 20)
  pool = addDie(pool, 4)
  pool = addDie(pool, 4)
  expect(poolNotations(pool)).toEqual(['3d4', '1d20'])
  expect(poolSize(pool)).toBe(4)
})

test('removing dice down to zero drops the die', () => {
  const pool = removeDie(removeDie({ 6: 2 }, 6), 6)
  expect(pool).toEqual({})
  expect(removeDie({}, 8)).toEqual({})
})

test('a die caps at the maximum count', () => {
  let pool: Pool = {}
  for (let i = 0; i < MAX_PER_DIE + 5; i++) pool = addDie(pool, 6)
  expect(pool[6]).toBe(MAX_PER_DIE)
})

test('expression shows modifiers with a real minus sign', () => {
  expect(formatExpression({ 4: 3, 6: 1 }, 2)).toBe('3d4 + 1d6 + 2')
  expect(formatExpression({ 20: 1 }, -1)).toBe('1d20 − 1')
  expect(formatExpression({ 20: 1 }, 0)).toBe('1d20')
  expect(formatExpression({}, 3)).toBe('')
})

test('rollPool stays in range and totals include the modifier', () => {
  const low = rollPool({ 4: 3, 100: 1 }, () => 0)
  expect(low).toEqual([
    { sides: 4, rolls: [1, 1, 1] },
    { sides: 100, rolls: [1] },
  ])
  const high = rollPool({ 12: 2 }, () => 0.9999)
  expect(high[0].rolls).toEqual([12, 12])
  expect(totalOf(low, 5)).toBe(9)
})
