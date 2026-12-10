import type { Monster } from '../data/srd'
import { abilityModifier } from './spellMath'

/** Proficiency bonus by Challenge Rating: +2 at CR 0–4, then +1 every 4 CR (CR 29–30 = +9). */
export const pbForCr = (cr: number) => (cr < 5 ? 2 : 2 + Math.ceil((cr - 4) / 4))

/** Grapple or Shove with an Unarmed Strike: 8 + STR modifier + Proficiency Bonus. */
export const unarmedStrikeDc = (strScore: number, pb: number) => 8 + abilityModifier(strScore) + pb

/**
 * The three Unarmed Strike options (SRD 5.2.1 Rules Glossary):
 *   Damage: attack roll at STR mod + PB; on a hit, 1 + STR mod Bludgeoning damage.
 *   Grapple / Shove: the target saves (STR or DEX, its choice) against 8 + STR mod + PB.
 */
export function unarmedStrike(strScore: number, pb: number) {
  const str = abilityModifier(strScore)
  return {
    str,
    pb,
    attack: str + pb,
    /** Never below 0: negative damage isn't a thing. */
    damage: Math.max(0, 1 + str),
    dc: 8 + str + pb,
  }
}

export interface GrappleAttack {
  /** e.g. "Tentacle" */
  name: string
  escapeDc: number
  /** e.g. "Large or smaller", when the stat block sets one */
  sizeLimit?: string
}

/** A stat block's own grapple attacks: entries that print "(escape DC N)". */
export function grappleAttacks(m: Monster): GrappleAttack[] {
  return [...m.traits, ...m.actions, ...m.bonusActions, ...m.reactions, ...m.legendaryActions].flatMap((e) => {
    const dc = e.desc.match(/escape DC (\d+)/)
    if (!dc) return []
    const size = e.desc.match(/\b(Tiny|Small|Medium|Large|Huge|Gargantuan) or smaller\b/)
    const attack: GrappleAttack = { name: e.name, escapeDc: Number(dc[1]) }
    if (size) attack.sizeLimit = `${size[1]} or smaller`
    return [attack]
  })
}

export const CR_OPTIONS = [0, 0.125, 0.25, 0.5, ...Array.from({ length: 30 }, (_, i) => i + 1)]
