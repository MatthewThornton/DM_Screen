import { describe, expect, test } from 'vitest'
import monstersJson from '../data/srd/monsters.json'
import type { Monster } from '../data/srd'
import {
  averageDamage,
  combineModes,
  criticalDamage,
  formatDamage,
  parseDamage,
  resolveTarget,
  statBlockAttacks,
  type MobAttacker,
  type MobTarget,
} from './mobMath'

const monsters = monstersJson as unknown as Monster[]

/** A d20 that returns the given rolls in order. */
const dice = (...rolls: number[]) => {
  let i = 0
  return () => {
    if (i >= rolls.length) throw new Error('ran out of scripted rolls')
    return rolls[i++]
  }
}

const skeletons: MobAttacker = { attackBonus: 5, damage: parseDamage('1d6 + 3')! }
const target = (over: Partial<MobTarget> = {}): MobTarget => ({
  id: 't',
  name: 'Target',
  baseAc: 15,
  acMod: 0,
  attacks: 1,
  mode: 'normal',
  displacement: false,
  ...over,
})

describe('damage expressions', () => {
  test('parse, average (rounded down once) and crit (dice twice, modifier once)', () => {
    const d = parseDamage('1d6 + 3')!
    expect(averageDamage(d)).toBe(6)
    expect(criticalDamage(d)).toBe(10)
    const multi = parseDamage('2d6+1d8+4')!
    expect(formatDamage(multi)).toBe('2d6 + 1d8 + 4')
    expect(averageDamage(multi)).toBe(15) // 7 + 4.5 + 4 = 15.5
    expect(criticalDamage(multi)).toBe(27) // 14 + 9 + 4
  })

  test('flat damage does not grow on a crit; garbage is rejected', () => {
    expect(averageDamage(parseDamage('1')!)).toBe(1)
    expect(criticalDamage(parseDamage('1')!)).toBe(1)
    expect(averageDamage(parseDamage('1d4 − 1')!)).toBe(1)
    expect(parseDamage('lots')).toBeNull()
    expect(parseDamage('1d6+')).toBeNull()
  })
})

describe('attack resolution', () => {
  test('natural 20 hits any AC and crits; natural 1 misses even if the total would hit', () => {
    const r = resolveTarget(target({ baseAc: 30, attacks: 2 }), { ...skeletons, attackBonus: 40 }, dice(20, 1))
    expect(r.attacks.map((a) => a.outcome)).toEqual(['crit', 'fumble'])
    expect(r.damage).toBe(10)
  })

  test('meeting the AC hits (the spreadsheet used > on some rows)', () => {
    const r = resolveTarget(target({ baseAc: 15 }), skeletons, dice(10)) // 10 + 5 = 15
    expect(r.attacks[0].outcome).toBe('hit')
  })

  test('AC modifier adds to base AC', () => {
    const r = resolveTarget(target({ baseAc: 16, acMod: 5, attacks: 2 }), skeletons, dice(15, 16))
    expect(r.ac).toBe(21)
    expect(r.attacks.map((a) => a.outcome)).toEqual(['miss', 'hit'])
  })

  test('no cap on the number of attackers', () => {
    const r = resolveTarget(target({ attacks: 25 }), skeletons, () => 10)
    expect(r.attacks).toHaveLength(25)
    expect(r.hits).toBe(25)
  })

  test('advantage keeps the higher die, disadvantage the lower', () => {
    expect(resolveTarget(target({ mode: 'advantage' }), skeletons, dice(3, 17)).attacks[0].natural).toBe(17)
    expect(resolveTarget(target({ mode: 'disadvantage' }), skeletons, dice(3, 17)).attacks[0].natural).toBe(3)
  })

  test('advantage and disadvantage cancel', () => {
    expect(combineModes(true, true)).toBe('normal')
    expect(combineModes(false, false)).toBe('normal')
    expect(combineModes(true, false)).toBe('advantage')
  })
})

describe('Cloak of Displacement', () => {
  test('disadvantage until the first damaging hit, then normal rolls', () => {
    // Attack 1: dis (4, 18) -> 4, miss. Attack 2: dis (12, 15) -> 12, 17 hits and drops the cloak.
    // Attack 3: normal single die (2) -> 7, miss.
    const r = resolveTarget(target({ attacks: 3, displacement: true }), skeletons, dice(4, 18, 12, 15, 2))
    expect(r.attacks.map((a) => [a.mode, a.displaced, a.outcome])).toEqual([
      ['disadvantage', true, 'miss'],
      ['disadvantage', true, 'hit'],
      ['normal', false, 'miss'],
    ])
    expect(r.cloakDroppedAt).toBe(2)
  })

  test('with advantage: straight rolls while the cloak is up, advantage after it drops', () => {
    // Attack 1: adv + cloak dis cancel -> one die (15) -> hit, cloak drops. Attack 2: advantage (3, 9) -> 9.
    const r = resolveTarget(target({ attacks: 2, displacement: true, mode: 'advantage' }), skeletons, dice(15, 3, 9))
    expect(r.attacks.map((a) => [a.mode, a.rolls])).toEqual([
      ['normal', [15]],
      ['advantage', [3, 9]],
    ])
    expect(r.cloakDroppedAt).toBe(1)
  })

  test('a cloak that never gets hit stays up for the whole volley', () => {
    const r = resolveTarget(target({ attacks: 2, displacement: true }), skeletons, dice(2, 3, 4, 5))
    expect(r.attacks.every((a) => a.displaced)).toBe(true)
    expect(r.cloakDroppedAt).toBeUndefined()
  })
})

test('stat block attacks parse from SRD monsters', () => {
  const byId = (id: string) => monsters.find((m) => m.id === id)!
  expect(statBlockAttacks(byId('skeleton'))).toEqual([
    { name: 'Shortsword', attackBonus: 5, damage: '1d6 + 3', averagePrinted: 6 },
    { name: 'Shortbow', attackBonus: 5, damage: '1d6 + 3', averagePrinted: 6 },
  ])
  expect(statBlockAttacks(byId('bat'))[0]).toMatchObject({ attackBonus: 4, damage: '1', averagePrinted: 1 })
  // Our average matches the printed average for every parsed SRD attack.
  for (const m of monsters) {
    for (const a of statBlockAttacks(m)) {
      const d = parseDamage(a.damage)
      expect(d, `${m.id} ${a.name}: ${a.damage}`).not.toBeNull()
      expect(averageDamage(d!), `${m.id} ${a.name}`).toBe(a.averagePrinted)
    }
  }
})
