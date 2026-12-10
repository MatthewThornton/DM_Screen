import type { Monster } from '../data/srd'

export const signed = (n: number) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`)

export const modifier = (score: number) => Math.floor((score - 10) / 2)

const FRACTIONS: Record<number, string> = { 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' }

export const formatCr = (cr: number) => FRACTIONS[cr] ?? String(cr)

/** "CR 10 (XP 5,900, or 7,200 in lair; PB +4)" */
export function crLine(m: Monster) {
  const xp = m.xp.toLocaleString('en-US')
  const lair = m.xpInLair ? `, or ${m.xpInLair.toLocaleString('en-US')} in lair` : ''
  return `${formatCr(m.cr)} (XP ${xp}${lair}; PB ${signed(m.proficiencyBonus)})`
}

/** 2024 stat blocks show initiative as a bonus and a score: "+7 (17)". */
export const initiativeLine = (m: Monster) => `${signed(m.initiative)} (${10 + m.initiative})`

/** 2024 stat blocks merge damage and condition immunities: "Poison; Charmed, Poisoned". */
export function immunitiesLine(m: Monster) {
  return [m.immunities.join(', '), m.conditionImmunities.join(', ')].filter(Boolean).join('; ')
}

export const sensesLine = (m: Monster) =>
  [m.senses, `Passive Perception ${m.passivePerception}`].filter(Boolean).join('; ')

export const skillsLine = (m: Monster) =>
  Object.entries(m.skills)
    .map(([name, bonus]) => `${name} ${signed(bonus)}`)
    .join(', ')
