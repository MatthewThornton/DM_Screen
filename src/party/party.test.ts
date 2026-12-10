import { expect, test } from 'vitest'
import { DEMO_PARTY, describeMember, exportParty, importParty, isDemoMember, normalizeMember, normalizeParty, safeUrl } from './party'

test('demo party survives normalizing unchanged', () => {
  expect(normalizeParty(DEMO_PARTY)).toEqual(DEMO_PARTY)
})

test('missing and bad fields get sensible values', () => {
  const m = normalizeMember({ name: '  Deo ', ac: '24', hpMax: 40, hpCurrent: 99, level: 42, spellSaveDc: '' }, 'x')
  expect(m).toMatchObject({ id: 'x', name: 'Deo', ac: 24, hpMax: 40, hpCurrent: 40, level: 20, spellSaveDc: null, speed: 30 })
  expect(normalizeMember({}, 'y').name).toBe('Unnamed')
})

test('unreadable storage becomes an empty party; duplicate ids are separated', () => {
  expect(normalizeParty('nope')).toEqual([])
  expect(normalizeParty(null)).toEqual([])
  const ids = normalizeParty([{ id: 'a', name: 'One' }, { id: 'a', name: 'Two' }]).map((m) => m.id)
  expect(new Set(ids).size).toBe(2)
})

test('only http(s) sheet links are kept', () => {
  expect(safeUrl('https://www.dndbeyond.com/characters/123')).toBe('https://www.dndbeyond.com/characters/123')
  expect(safeUrl('javascript:alert(1)')).toBe('')
  expect(normalizeMember({ sheetUrl: 'javascript:alert(1)' }, 'z').sheetUrl).toBe('')
})

test('describe shows level, species, class and subclass', () => {
  const m = normalizeMember({ name: 'A', level: 20, species: 'Aasimar', className: 'Paladin', subclass: 'Oath of Devotion' }, 'a')
  expect(describeMember(m)).toBe('Lvl 20 · Aasimar · Paladin / Oath of Devotion')
  expect(describeMember(normalizeMember({ name: 'B' }, 'b'))).toBe('Lvl 1')
})

test('demo characters are recognised', () => {
  expect(DEMO_PARTY.every(isDemoMember)).toBe(true)
  expect(isDemoMember(normalizeMember({ id: 'abc' }, 'abc'))).toBe(false)
})

test('export and import round-trip; bad files give readable errors', () => {
  expect(importParty(exportParty(DEMO_PARTY))).toEqual(DEMO_PARTY)
  expect(importParty(JSON.stringify([{ name: 'Solo', ac: 12 }]))[0]).toMatchObject({ name: 'Solo', ac: 12 })
  expect(() => importParty('not json')).toThrow(/valid JSON/)
  expect(() => importParty('{"hello": 1}')).toThrow(/No party found/)
  expect(() => importParty('[]')).toThrow(/no characters/)
})
