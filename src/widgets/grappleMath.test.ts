import { expect, test } from 'vitest'
import monstersJson from '../data/srd/monsters.json'
import type { Monster } from '../data/srd'
import { grappleAttacks, pbForCr, unarmedStrike, unarmedStrikeDc } from './grappleMath'

const monsters = monstersJson as unknown as Monster[]
const byId = (id: string) => monsters.find((m) => m.id === id)!

test('PB by CR matches the table', () => {
  expect([0, 0.5, 4, 5, 8, 9, 12, 13, 16, 17, 20, 21, 24, 25, 28, 29, 30].map(pbForCr)).toEqual([
    2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9,
  ])
})

test('PB by CR matches every SRD stat block', () => {
  for (const m of monsters) expect(pbForCr(m.cr), m.id).toBe(m.proficiencyBonus)
})

test('unarmed strike DC', () => {
  expect(unarmedStrikeDc(21, 4)).toBe(17) // Aboleth's STR and PB
  expect(unarmedStrikeDc(10, 2)).toBe(10)
})

test('stat block grapple attacks keep their own escape DC and size limit', () => {
  expect(grappleAttacks(byId('aboleth'))).toEqual([{ name: 'Tentacle', escapeDc: 14, sizeLimit: 'Large or smaller' }])
  expect(grappleAttacks(byId('behir'))).toEqual([{ name: 'Constrict', escapeDc: 16, sizeLimit: 'Large or smaller' }])
  expect(grappleAttacks(byId('goblin-warrior'))).toEqual([])
})

test('unarmed strike: attack, damage and DC', () => {
  // Aboleth: STR 21 (+5), PB +4.
  expect(unarmedStrike(21, 4)).toEqual({ str: 5, pb: 4, attack: 9, damage: 6, dc: 17 })
  // STR 8 (-1), PB +2: damage is 1 + (-1) = 0.
  expect(unarmedStrike(8, 2)).toMatchObject({ attack: 1, damage: 0, dc: 9 })
})
