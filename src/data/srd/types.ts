// Shapes of the bundled SRD 5.2.1 snapshot (src/data/srd/*.json).
// Produced by scripts/import-srd.ts; never edit the JSON by hand.

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'

export interface StatBlockEntry {
  name: string
  /** Markdown-ish text from the SRD (may contain **bold** run-ins). */
  desc: string
  /** e.g. "3/Day (4/Day in Lair)", "Recharge 5–6", "Recharges after a Short or Long Rest" */
  usage?: string
}

export interface Monster {
  id: string
  name: string
  size: string
  type: string
  alignment: string
  ac: number
  /** Armor worn, when the SRD lists it, e.g. "Leather Armor, Shield". */
  acNote?: string
  hp: number
  hpFormula: string
  /** e.g. "10 ft., Swim 40 ft." */
  speed: string
  initiative: number
  /** "srd" = the stat block's printed initiative; "dex" = fell back to the DEX modifier. */
  initiativeSource: 'srd' | 'dex'
  abilities: Record<Ability, number>
  saves: Partial<Record<Ability, number>>
  skills: Record<string, number>
  vulnerabilities: string[]
  resistances: string[]
  immunities: string[]
  conditionImmunities: string[]
  /** e.g. "Darkvision 120 ft." (passive Perception is separate) */
  senses: string
  passivePerception: number
  languages: string
  cr: number
  xp: number
  xpInLair?: number
  proficiencyBonus: number
  gear?: string
  traits: StatBlockEntry[]
  actions: StatBlockEntry[]
  bonusActions: StatBlockEntry[]
  reactions: StatBlockEntry[]
  legendaryActions: StatBlockEntry[]
}

export interface Spell {
  id: string
  name: string
  /** 0 = cantrip */
  level: number
  school: string
  classes: string[]
  castingTime: string
  ritual: boolean
  range: string
  components: string[]
  material?: string
  duration: string
  concentration: boolean
  description: string
  higherLevel?: string
}

export interface Condition {
  id: string
  name: string
  description: string
}

export interface MagicItem {
  id: string
  name: string
  category: string
  rarity: string
  attunement: boolean
  /** true for a specific version of a parent item (e.g. "Armor of Resistance (Fire)"). */
  isVariant: boolean
  description: string
}

export interface SrdMeta {
  srdVersion: '5.2.1'
  attribution: string
  importedAt: string
  sources: { name: string; url: string; note: string }[]
  counts: Record<'monsters' | 'spells' | 'conditions' | 'magicItems', number>
  knownGaps: string[]
}
