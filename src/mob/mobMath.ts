// Mob attacks: many identical attackers against several targets, resolved one attack at a time.
// Rules (SRD 5.2.1):
//   - Hit if d20 + bonus >= AC (meeting the AC hits).
//   - Natural 20: hits regardless of AC, and is a Critical Hit (damage dice rolled twice, modifiers once).
//   - Natural 1: misses regardless of modifiers or AC.
//   - Advantage: roll two d20s, keep the higher; Disadvantage: keep the lower. Any Advantage plus any
//     Disadvantage cancel, however many sources of each.
//   - Cloak of Displacement: attackers have Disadvantage until the wearer takes damage; then it stops
//     working until the start of the wearer's next turn (and it is suppressed while their Speed is 0).
//   - Shield (1st-level spell): a Reaction taken when hit by an attack roll; +5 AC until the start of the
//     caster's next turn, including against the triggering attack. One Reaction, so once per round.

import type { Monster } from '../data/srd'

export type RollMode = 'normal' | 'advantage' | 'disadvantage'

/**
 * none: no Shield.
 * active: Shield is already up (cast earlier this round): +5 AC to every attack.
 * reaction: the player decides. When a hit lands that +5 AC would turn into a miss, the volley pauses on
 *   that target until they choose to cast Shield or take the hit (see ShieldDecisions). A natural 20, or a
 *   hit that beats AC + 5, can't be stopped, so no question is asked for those.
 */
export type ShieldMode = 'none' | 'active' | 'reaction'

export const SHIELD_BONUS = 5

export interface DamageDice {
  dice: { count: number; sides: number }[]
  flat: number
}

export interface MobAttacker {
  attackBonus: number
  damage: DamageDice
}

export interface MobTarget {
  id: string
  name: string
  baseAc: number
  /** Temporary AC changes, e.g. +5 from Shield or +2 from cover. */
  acMod: number
  /** How many attacks the mob makes against this target this round. No upper limit. */
  attacks: number
  /** Advantage/Disadvantage from everything except the cloak (Prone, Dodge, Pack Tactics, …). */
  mode: RollMode
  /** Wearing an active Cloak of Displacement. */
  displacement: boolean
  shield?: ShieldMode
}

export type Outcome = 'crit' | 'hit' | 'miss' | 'fumble'

export interface AttackResult {
  /** 1-based position in this target's sequence */
  index: number
  mode: RollMode
  /** One d20, or two with Advantage/Disadvantage */
  rolls: number[]
  natural: number
  total: number
  outcome: Outcome
  damage: number
  /** This attack had the cloak's Disadvantage */
  displaced: boolean
  /** Shield's +5 applied to this attack */
  shielded: boolean
  /** Shield was cast in reaction to this attack (turning it into a miss) */
  shieldCast?: boolean
}

export interface TargetResult {
  targetId: string
  ac: number
  attacks: AttackResult[]
  hits: number
  crits: number
  damage: number
  /** The attack whose damage shut the cloak off, if it did. */
  cloakDroppedAt?: number
  /** The attack Shield was cast against, if it was. */
  shieldCastAt?: number
  /**
   * Waiting for the player: this attack hit, and Shield would turn it into a miss. Attacks after it are
   * not resolved yet, and totals cover only the attacks before it.
   */
  pendingShieldAt?: number
}

export type D20 = () => number

/** The player's answers so far, per target, when Shield is 'reaction'. */
export interface ShieldDecisions {
  /** Attacks where they chose to take the hit and keep their Reaction */
  declined: number[]
  /** The attack they cast Shield against */
  castAt?: number
}

/** A d20 that replays fixed rolls, so a volley can be re-resolved after each Shield decision. */
export function scriptedD20(rolls: readonly number[]): D20 {
  let i = 0
  return () => {
    if (i >= rolls.length) throw new Error('Not enough pre-rolled dice for this volley')
    return rolls[i++]
  }
}

/** Every d20 a volley could need: two per attack (Advantage/Disadvantage). */
export const preRoll = (attacks: number, d20: D20 = rollD20) =>
  Array.from({ length: Math.max(0, Math.floor(attacks)) * 2 }, () => d20())

export const rollD20: D20 = () => 1 + Math.floor(Math.random() * 20)

/** Advantage and Disadvantage from any number of sources cancel to a single mode. */
export function combineModes(advantage: boolean, disadvantage: boolean): RollMode {
  if (advantage === disadvantage) return 'normal'
  return advantage ? 'advantage' : 'disadvantage'
}

/** "1d6 + 3", "2d6+1d8+4", "1", "1d4 - 1". Returns null if it isn't a dice expression. */
export function parseDamage(expr: string): DamageDice | null {
  // Stat blocks write minus as U+2212 or as an en dash.
  const s = expr.replace(/[−–]/g, '-').replace(/\s+/g, '')
  if (!/^[+-]?(\d+(d\d+)?)([+-]\d+(d\d+)?)*$/i.test(s)) return null
  const result: DamageDice = { dice: [], flat: 0 }
  for (const [, sign, term] of s.matchAll(/([+-]?)(\d+(?:d\d+)?)/gi)) {
    const neg = sign === '-'
    const d = term.toLowerCase().split('d')
    if (d.length === 2) {
      if (neg) return null // "minus a die" isn't a stat block thing
      result.dice.push({ count: Number(d[0]), sides: Number(d[1]) })
    } else {
      result.flat += neg ? -Number(term) : Number(term)
    }
  }
  return result
}

const diceAverage = (d: DamageDice) => d.dice.reduce((sum, { count, sides }) => sum + (count * (sides + 1)) / 2, 0)

/** Stat block style: average of the whole expression, rounded down once. Never below 0. */
export const averageDamage = (d: DamageDice) => Math.max(0, Math.floor(diceAverage(d) + d.flat))

/** Critical Hit: dice twice, modifiers once. Flat damage (no dice) is unchanged. */
export const criticalDamage = (d: DamageDice) => Math.max(0, Math.floor(2 * diceAverage(d) + d.flat))

export const formatDamage = (d: DamageDice) => {
  const dice = d.dice.map(({ count, sides }) => `${count}d${sides}`).join(' + ')
  if (!dice) return String(d.flat)
  if (!d.flat) return dice
  return `${dice} ${d.flat > 0 ? '+' : '−'} ${Math.abs(d.flat)}`
}

export function resolveAttack(
  index: number,
  mode: RollMode,
  displaced: boolean,
  ac: number,
  mob: MobAttacker,
  d20: D20,
  shielded = false,
): AttackResult {
  const rolls = mode === 'normal' ? [d20()] : [d20(), d20()]
  const natural = mode === 'advantage' ? Math.max(...rolls) : mode === 'disadvantage' ? Math.min(...rolls) : rolls[0]
  const total = natural + mob.attackBonus
  const outcome: Outcome = natural === 1 ? 'fumble' : natural === 20 ? 'crit' : total >= ac ? 'hit' : 'miss'
  const damage =
    outcome === 'crit' ? criticalDamage(mob.damage) : outcome === 'hit' ? averageDamage(mob.damage) : 0
  return { index, mode, rolls, natural, total, outcome, damage, displaced, shielded }
}

/** Resolves every attack against one target, in order, switching the cloak off after the first damaging hit. */
export function resolveTarget(
  target: MobTarget,
  mob: MobAttacker,
  d20: D20 = rollD20,
  decisions: ShieldDecisions = { declined: [] },
): TargetResult {
  const ac = target.baseAc + target.acMod
  let cloakUp = target.displacement
  let cloakDroppedAt: number | undefined
  let shieldUp = target.shield === 'active'
  let shieldCastAt: number | undefined
  let pendingShieldAt: number | undefined
  let pendingAttack: AttackResult | undefined
  const attacks: AttackResult[] = []
  for (let i = 1; i <= Math.max(0, Math.floor(target.attacks)); i++) {
    const mode = combineModes(target.mode === 'advantage', target.mode === 'disadvantage' || cloakUp)
    let attack = resolveAttack(i, mode, cloakUp, ac + (shieldUp ? SHIELD_BONUS : 0), mob, d20, shieldUp)
    // Shield as a Reaction: the player chooses, but only when +5 would turn this hit into a miss.
    if (target.shield === 'reaction' && !shieldUp && attack.outcome === 'hit' && attack.total < ac + SHIELD_BONUS) {
      if (decisions.castAt === i) {
        shieldUp = true
        shieldCastAt = i
        attack = { ...attack, outcome: 'miss', damage: 0, shielded: true, shieldCast: true }
      } else if (!decisions.declined.includes(i)) {
        pendingShieldAt = i
        pendingAttack = attack
        break
      }
    }
    attacks.push(attack)
    if (cloakUp && attack.damage > 0) {
      cloakUp = false
      cloakDroppedAt = i
    }
  }
  const result: TargetResult = {
    targetId: target.id,
    ac,
    attacks,
    hits: attacks.filter((a) => a.outcome === 'hit' || a.outcome === 'crit').length,
    crits: attacks.filter((a) => a.outcome === 'crit').length,
    damage: attacks.reduce((sum, a) => sum + a.damage, 0),
  }
  if (cloakDroppedAt) result.cloakDroppedAt = cloakDroppedAt
  if (shieldCastAt) result.shieldCastAt = shieldCastAt
  if (pendingShieldAt && pendingAttack) {
    result.pendingShieldAt = pendingShieldAt
    result.attacks = [...attacks, pendingAttack]
  }
  return result
}

export interface StatBlockAttack {
  name: string
  attackBonus: number
  /** As printed, e.g. "1d6 + 3" or "1" */
  damage: string
  averagePrinted: number
}

/** A monster's attack-roll actions with their bonus and main damage (riders like "plus 2 (1d4)" are not included). */
export function statBlockAttacks(m: Monster): StatBlockAttack[] {
  return m.actions.flatMap((a) => {
    const hit = a.desc.match(/Attack Roll: ([+−–-]\d+)[\s\S]*?Hit: (\d+)(?: \(([^)]+)\))? \w+ damage/)
    if (!hit) return []
    return [
      {
        name: a.name,
        attackBonus: Number(hit[1].replace(/[\u2212\u2013]/, '-')),
        damage: hit[3] ?? hit[2],
        averagePrinted: Number(hit[2]),
      },
    ]
  })
}
