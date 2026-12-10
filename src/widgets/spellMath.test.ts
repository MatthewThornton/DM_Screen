import { expect, test } from 'vitest'
import { proficiencyBonus, spellcasting } from './spellMath'

test('proficiency bonus by level', () => {
  expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6])
})

test('spell save DC = 8 + ability modifier + proficiency bonus', () => {
  // Level 5 caster with 16 in the spellcasting ability: 8 + 3 + 3.
  expect(spellcasting(16, 5)).toEqual({ mod: 3, pb: 3, saveDc: 14, attack: 6 })
  // Level 1 caster with 15: 8 + 2 + 2.
  expect(spellcasting(15, 1)).toEqual({ mod: 2, pb: 2, saveDc: 12, attack: 4 })
  // Level 17 caster with 20: 8 + 5 + 6.
  expect(spellcasting(20, 17).saveDc).toBe(19)
})
