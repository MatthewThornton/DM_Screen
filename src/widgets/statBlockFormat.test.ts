import { expect, test } from 'vitest'
import { parseBold } from '../components/RichText'
import monsters from '../data/srd/monsters.json'
import type { Monster } from '../data/srd'
import { crLine, formatCr, immunitiesLine, initiativeLine, sensesLine, signed, skillsLine } from './statBlockFormat'

const byId = (id: string) => (monsters as unknown as Monster[]).find((m) => m.id === id)!

test('numbers print the way stat blocks do', () => {
  expect(signed(3)).toBe('+3')
  expect(signed(0)).toBe('+0')
  expect(signed(-1)).toBe('−1')
  expect(formatCr(0.125)).toBe('1/8')
  expect(formatCr(0.5)).toBe('1/2')
  expect(formatCr(17)).toBe('17')
})

test('aboleth lines match its 2024 stat block', () => {
  const m = byId('aboleth')
  expect(initiativeLine(m)).toBe('+7 (17)')
  expect(crLine(m)).toBe('10 (XP 5,900, or 7,200 in lair; PB +4)')
  expect(sensesLine(m)).toBe('Darkvision 120 ft.; Passive Perception 20')
})

test('immunities merge damage and conditions; skills list with bonuses', () => {
  const m = byId('adult-red-dragon')
  expect(immunitiesLine(m)).toBe('Fire')
  expect(skillsLine(m)).toBe('Perception +13, Stealth +6')
})

test('parseBold splits run-ins', () => {
  expect(parseBold("**Can't See.** You can't see.")).toEqual([
    { text: "Can't See.", bold: true },
    { text: " You can't see.", bold: false },
  ])
  expect(parseBold('plain')).toEqual([{ text: 'plain', bold: false }])
})
