// Pure transforms from the 5e-bits 2024 SRD JSON into the app's slim snapshot types.
// No I/O here so vitest can cover it with fixtures.

import type {
  Ability,
  Condition,
  MagicItem,
  Monster,
  Spell,
  StatBlockEntry,
} from '../../src/data/srd/types.ts'

// ---- Raw shapes (only the fields we read) ---------------------------------

interface RawRef {
  index: string
  name: string
}

interface RawUsage {
  type: string
  times?: number
  times_in_lair?: number
  dice?: string
  min_value?: number
  rest_types?: string[]
}

interface RawSpellcasting {
  spells?: { index: string; name: string; level: number; usage?: { type: string; times?: number } }[]
}

interface RawEntry {
  name: string
  desc: string
  usage?: RawUsage
  spellcasting?: RawSpellcasting
}

export interface RawMonster {
  index: string
  name: string
  size: string
  type: string
  alignment: string
  armor_class: { value: number; armor?: RawRef[] }[]
  hit_points: number
  hit_points_roll: string
  speed: Record<string, string | boolean>
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  proficiencies?: { value: number; proficiency: RawRef }[]
  damage_vulnerabilities?: string[]
  damage_resistances?: string[]
  damage_immunities?: string[]
  condition_immunities?: (RawRef & { note?: string })[]
  senses: Record<string, string | number>
  languages: string
  challenge_rating: number
  xp: number
  xp_in_lair?: number | null
  proficiency_bonus: number
  gear?: string | null
  special_abilities?: RawEntry[]
  actions?: RawEntry[]
  bonus_actions?: RawEntry[]
  reactions?: RawEntry[]
  legendary_actions?: RawEntry[]
  forms?: RawRef[] | null
}

export interface RawSpell {
  index: string
  name: string
  level: number
  school: RawRef
  classes?: RawRef[]
  casting_time: string
  ritual: boolean
  range: string
  components?: string[]
  material?: string
  duration: string
  concentration: boolean
  description: string | string[]
  higher_level?: string | string[]
}

export interface RawCondition {
  index: string
  name: string
  description: string | string[]
}

export interface RawMagicItem {
  index: string
  name: string
  equipment_category: RawRef
  rarity: { name: string }
  attunement: boolean
  variant: boolean
  desc: string[]
}

// ---- Helpers ---------------------------------------------------------------

const joinText = (t: string | string[] | undefined) => (Array.isArray(t) ? t.join('\n\n') : (t ?? '')).trim()

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const titleCase = (s: string) => s.split(' ').map(capitalize).join(' ')

export const abilityMod = (score: number) => Math.floor((score - 10) / 2)

const SAVE_KEYS: Record<string, Ability> = {
  str: 'str',
  dex: 'dex',
  con: 'con',
  int: 'int',
  wis: 'wis',
  cha: 'cha',
}

export function formatUsage(u: RawUsage | undefined, where: string): string | undefined {
  if (!u) return undefined
  switch (u.type) {
    case 'per day': {
      const lair = u.times_in_lair ? ` (${u.times_in_lair}/Day in Lair)` : ''
      return `${u.times}/Day${lair}`
    }
    case 'recharge on roll':
      return u.min_value === 6 ? 'Recharge 6' : `Recharge ${u.min_value}–6`
    case 'recharge after rest': {
      const rests = (u.rest_types ?? []).map(capitalize).join(' or ')
      return `Recharges after a ${rests} Rest`
    }
    default:
      throw new Error(`${where}: unknown usage type "${u.type}"`)
  }
}

export function formatSpeed(speed: Record<string, string | boolean>): string {
  const parts: string[] = []
  if (typeof speed.walk === 'string') parts.push(speed.walk)
  for (const mode of ['burrow', 'climb', 'fly', 'swim']) {
    const v = speed[mode]
    if (typeof v !== 'string') continue
    parts.push(`${capitalize(mode)} ${v}${mode === 'fly' && speed.hover === true ? ' (hover)' : ''}`)
  }
  return parts.join(', ')
}

export function formatSenses(senses: Record<string, string | number>): string {
  return ['blindsight', 'darkvision', 'tremorsense', 'truesight']
    .filter((k) => typeof senses[k] === 'string')
    .map((k) => `${capitalize(k)} ${senses[k]}`)
    .join(', ')
}

/**
 * The 5e-bits data keeps a monster's spell list only in `spellcasting.spells`; its `desc` stops at
 * "casts one of the following spells:". Rebuild the list the way 2024 stat blocks print it:
 *   At Will: Command (level 2 version), Detect Magic
 *   1/Day Each: Fireball (level 5 version), Scrying
 * `baseLevels` maps spell id -> the spell's own level, to mark upcast versions.
 */
export function formatSpellList(
  sc: RawSpellcasting | undefined,
  desc: string,
  baseLevels: ReadonlyMap<string, number>,
  where: string,
): string | undefined {
  const spells = sc?.spells ?? []
  if (!spells.length || spells.every((sp) => desc.toLowerCase().includes(sp.name.toLowerCase()))) return undefined
  const groups = new Map<string, string[]>()
  for (const sp of spells) {
    const u = sp.usage
    const label =
      !u ? '' : u.type === 'at will' ? 'At Will' : u.type === 'per day' ? `${u.times}/Day` : undefined
    if (label === undefined) throw new Error(`${where}: unknown spell usage "${u?.type}"`)
    const base = baseLevels.get(sp.index)
    const name = base !== undefined && sp.level > base ? `${sp.name} (level ${sp.level} version)` : sp.name
    groups.set(label, [...(groups.get(label) ?? []), name])
  }
  return [...groups]
    .map(([label, names]) => {
      if (!label) return names.join(', ')
      const each = label !== 'At Will' && names.length > 1 ? ' Each' : ''
      return `${label}${each}: ${names.join(', ')}`
    })
    .join('\n')
}

const entries = (
  list: RawEntry[] | undefined,
  where: string,
  baseLevels: ReadonlyMap<string, number>,
): StatBlockEntry[] =>
  (list ?? []).map((e) => {
    const at = `${where} "${e.name}"`
    const usage = formatUsage(e.usage, at)
    const spellList = formatSpellList(e.spellcasting, e.desc, baseLevels, at)
    const desc = spellList ? `${e.desc.trim()}\n${spellList}` : e.desc.trim()
    return usage ? { name: e.name, desc, usage } : { name: e.name, desc }
  })

// ---- Transforms ------------------------------------------------------------

/**
 * `initiative` maps monster id -> printed initiative bonus (from Open5e); missing ids fall back to DEX.
 * `spellLevels` maps spell id -> the spell's own level (to mark upcast versions in spell lists).
 */
export function toMonster(
  m: RawMonster,
  initiative: ReadonlyMap<string, number>,
  spellLevels: ReadonlyMap<string, number> = new Map(),
): Monster {
  const saves: Partial<Record<Ability, number>> = {}
  const skills: Record<string, number> = {}
  for (const p of m.proficiencies ?? []) {
    const idx = p.proficiency.index
    if (idx.startsWith('saving-throw-')) {
      const key = SAVE_KEYS[idx.slice('saving-throw-'.length)]
      if (!key) throw new Error(`${m.index}: unknown save "${idx}"`)
      saves[key] = p.value
    } else if (idx.startsWith('skill-')) {
      skills[p.proficiency.name.replace(/^Skill:\s*/, '')] = p.value
    }
  }

  const ac = m.armor_class[0]
  const acNote = ac?.armor?.map((a) => a.name).join(', ')
  // Shape-shifter forms ("werewolf-wolf", "vampire-mist") share one 2024 stat block, so they
  // take the base creature's initiative when Open5e only lists the base ("werewolf").
  const printed =
    initiative.get(m.index) ?? (m.forms?.length ? initiative.get(m.index.replace(/-[^-]+$/, '')) : undefined)
  const where = m.index

  const monster: Monster = {
    id: m.index,
    name: m.name,
    size: m.size,
    type: capitalize(m.type),
    alignment: titleCase(m.alignment),
    ac: ac?.value,
    hp: m.hit_points,
    hpFormula: m.hit_points_roll,
    speed: formatSpeed(m.speed),
    initiative: printed ?? abilityMod(m.dexterity),
    initiativeSource: printed === undefined ? 'dex' : 'srd',
    abilities: {
      str: m.strength,
      dex: m.dexterity,
      con: m.constitution,
      int: m.intelligence,
      wis: m.wisdom,
      cha: m.charisma,
    },
    saves,
    skills,
    vulnerabilities: (m.damage_vulnerabilities ?? []).map(capitalize),
    resistances: (m.damage_resistances ?? []).map(capitalize),
    immunities: (m.damage_immunities ?? []).map(capitalize),
    conditionImmunities: (m.condition_immunities ?? []).map((c) => (c.note ? `${c.name} (${c.note})` : c.name)),
    senses: formatSenses(m.senses),
    passivePerception: Number(m.senses.passive_perception),
    languages: m.languages,
    cr: m.challenge_rating,
    xp: m.xp,
    proficiencyBonus: m.proficiency_bonus,
    traits: entries(m.special_abilities, `${where} trait`, spellLevels),
    actions: entries(m.actions, `${where} action`, spellLevels),
    bonusActions: entries(m.bonus_actions, `${where} bonus action`, spellLevels),
    reactions: entries(m.reactions, `${where} reaction`, spellLevels),
    legendaryActions: entries(m.legendary_actions, `${where} legendary action`, spellLevels),
  }
  if (acNote) monster.acNote = acNote
  if (m.xp_in_lair) monster.xpInLair = m.xp_in_lair
  if (m.gear) monster.gear = m.gear
  return monster
}

export function toSpell(s: RawSpell): Spell {
  const spell: Spell = {
    id: s.index,
    name: s.name,
    level: s.level,
    school: s.school.name,
    classes: (s.classes ?? []).map((c) => c.name),
    castingTime: s.casting_time,
    ritual: s.ritual,
    range: s.range,
    components: s.components ?? [],
    duration: s.duration,
    concentration: s.concentration,
    description: joinText(s.description),
  }
  if (s.material) spell.material = s.material
  const higher = joinText(s.higher_level)
  if (higher) spell.higherLevel = higher
  return spell
}

export const toCondition = (c: RawCondition): Condition => ({
  id: c.index,
  name: c.name,
  description: joinText(c.description),
})

export const toMagicItem = (i: RawMagicItem): MagicItem => ({
  id: i.index,
  name: i.name,
  category: i.equipment_category.name,
  rarity: i.rarity.name,
  attunement: i.attunement,
  isVariant: i.variant,
  description: joinText(i.desc),
})

// ---- Validation ------------------------------------------------------------

/** Returns a list of problems; empty means the record is usable. */
export function problems(kind: string, record: object, required: readonly string[]): string[] {
  const r = record as Record<string, unknown>
  const id = typeof r.id === 'string' ? r.id : '(no id)'
  return required.flatMap((field) => {
    const v = r[field]
    const ok = typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' ? v.trim() !== '' : v !== undefined && v !== null
    return ok ? [] : [`${kind} ${id}: missing ${field}`]
  })
}

export const REQUIRED = {
  monster: ['id', 'name', 'size', 'type', 'ac', 'hp', 'hpFormula', 'speed', 'initiative', 'passivePerception', 'cr', 'xp'],
  spell: ['id', 'name', 'level', 'school', 'castingTime', 'range', 'duration', 'description'],
  condition: ['id', 'name', 'description'],
  magicItem: ['id', 'name', 'category', 'rarity', 'description'],
} as const

export const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
