// Spellcasting math (SRD 5.2.1): unchanged from 2014.
//   Spell save DC         = 8 + spellcasting ability modifier + Proficiency Bonus
//   Spell attack modifier =     spellcasting ability modifier + Proficiency Bonus

export const abilityModifier = (score: number) => Math.floor((score - 10) / 2)

/** Character level 1–20 -> +2 … +6 (rises at levels 5, 9, 13 and 17). */
export const proficiencyBonus = (level: number) => 2 + Math.floor((Math.min(Math.max(level, 1), 20) - 1) / 4)

export function spellcasting(abilityScore: number, level: number) {
  const mod = abilityModifier(abilityScore)
  const pb = proficiencyBonus(level)
  return { mod, pb, saveDc: 8 + mod + pb, attack: mod + pb }
}

export const PB_BY_LEVEL = [
  { levels: '1–4', pb: 2 },
  { levels: '5–8', pb: 3 },
  { levels: '9–12', pb: 4 },
  { levels: '13–16', pb: 5 },
  { levels: '17–20', pb: 6 },
]
