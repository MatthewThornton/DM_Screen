import { expect, test } from 'vitest'
import { ACTION_RULE_GROUPS } from './actionRules'

const all = ACTION_RULE_GROUPS.flatMap((g) => g.rules)
const rule = (id: string) => all.find((r) => r.id === id)!

test('every rule has a unique id, a summary and SRD text', () => {
  expect(new Set(all.map((r) => r.id)).size).toBe(all.length)
  for (const r of all) {
    expect(r.summary.length, r.id).toBeGreaterThan(10)
    expect(r.text.length, r.id).toBeGreaterThan(40)
  }
})

test('grapple and shove text carries the 2024 numbers', () => {
  const u = rule('unarmed-strike').text
  expect(u).toContain('**Grapple.**')
  expect(u).toContain('**Shove.**')
  expect(u).toContain('8 plus your Strength modifier and Proficiency Bonus')
  expect(u).toContain('no more than one size larger')
  expect(rule('grappling').text).toContain('Strength (Athletics) or Dexterity (Acrobatics)')
})

test('reference tables survived extraction', () => {
  expect(rule('search').text).toContain('**Perception:** Concealed creature or object')
  expect(rule('study').text).toContain('**Religion:**')
  expect(rule('influence').text).toContain('**Wisdom (Animal Handling):**')
  expect(rule('hide').text).toContain('DC 15 Dexterity (Stealth)')
})
