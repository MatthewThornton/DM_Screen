import { describe, expect, test } from 'vitest'
import {
  formatSenses,
  formatSpeed,
  formatUsage,
  problems,
  REQUIRED,
  toMagicItem,
  toMonster,
  toSpell,
  type RawMonster,
} from './transform.ts'

// Trimmed copies of real 5e-bits 2024 records.
const goblinWarrior: RawMonster = {
  index: 'goblin-warrior',
  name: 'Goblin Warrior',
  size: 'Small',
  type: 'fey',
  alignment: 'chaotic neutral',
  armor_class: [{ value: 15, armor: [{ index: 'leather-armor', name: 'Leather Armor' }, { index: 'shield', name: 'Shield' }] }],
  hit_points: 10,
  hit_points_roll: '3d6',
  speed: { walk: '30 ft.' },
  strength: 8,
  dexterity: 15,
  constitution: 10,
  intelligence: 10,
  wisdom: 8,
  charisma: 8,
  proficiencies: [{ value: 6, proficiency: { index: 'skill-stealth', name: 'Skill: Stealth' } }],
  damage_vulnerabilities: [],
  damage_resistances: [],
  damage_immunities: [],
  condition_immunities: [],
  senses: { darkvision: '60 ft.', passive_perception: 9 },
  languages: 'Common, Goblin',
  challenge_rating: 0.25,
  xp: 50,
  xp_in_lair: null,
  proficiency_bonus: 2,
  gear: 'Leather Armor, Scimitar, Shield, Shortbow',
  special_abilities: [],
  actions: [{ name: 'Scimitar', desc: 'Melee Attack Roll: +4, reach 5 ft. Hit: 5 (1d6 + 2) Slashing damage.' }],
  bonus_actions: [{ name: 'Nimble Escape', desc: 'The goblin takes the Disengage or Hide action.' }],
  reactions: [],
  legendary_actions: [],
}

const aboleth: RawMonster = {
  ...goblinWarrior,
  index: 'aboleth',
  name: 'Aboleth',
  size: 'Large',
  type: 'aberration',
  alignment: 'lawful evil',
  armor_class: [{ value: 17 }],
  hit_points: 150,
  hit_points_roll: '20d10 + 40',
  speed: { walk: '10 ft.', swim: '40 ft.' },
  dexterity: 9,
  proficiencies: [
    { value: 3, proficiency: { index: 'saving-throw-dex', name: 'Saving Throw: DEX' } },
    { value: 6, proficiency: { index: 'saving-throw-con', name: 'Saving Throw: CON' } },
  ],
  condition_immunities: [{ index: 'charmed', name: 'Charmed', note: 'with Mind Blank' }],
  senses: { darkvision: '120 ft.', passive_perception: 20 },
  challenge_rating: 10,
  xp: 5900,
  xp_in_lair: 7200,
  gear: null,
  special_abilities: [
    {
      name: 'Legendary Resistance',
      desc: 'If the aboleth fails a saving throw, it can choose to succeed instead.',
      usage: { type: 'per day', times: 3, times_in_lair: 4 },
    },
  ],
  legendary_actions: [{ name: 'Lash', desc: 'The aboleth makes one Tentacle attack.' }],
}

describe('toMonster', () => {
  test('goblin warrior: armor note, skills, DEX fallback when no printed initiative', () => {
    const m = toMonster(goblinWarrior, new Map())
    expect(m).toMatchObject({
      id: 'goblin-warrior',
      type: 'Fey',
      alignment: 'Chaotic Neutral',
      ac: 15,
      acNote: 'Leather Armor, Shield',
      speed: '30 ft.',
      senses: 'Darkvision 60 ft.',
      passivePerception: 9,
      skills: { Stealth: 6 },
      initiative: 2,
      initiativeSource: 'dex',
      gear: 'Leather Armor, Scimitar, Shield, Shortbow',
    })
    expect(m.xpInLair).toBeUndefined()
    expect(m.bonusActions).toEqual([{ name: 'Nimble Escape', desc: 'The goblin takes the Disengage or Hide action.' }])
    expect(problems('monster', m, REQUIRED.monster)).toEqual([])
  })

  test('aboleth: printed initiative beats DEX, saves, usage, lair XP', () => {
    const m = toMonster(aboleth, new Map([['aboleth', 7]]))
    expect(m.initiative).toBe(7)
    expect(m.initiativeSource).toBe('srd')
    expect(m.saves).toEqual({ dex: 3, con: 6 })
    expect(m.acNote).toBeUndefined()
    expect(m.speed).toBe('10 ft., Swim 40 ft.')
    expect(m.conditionImmunities).toEqual(['Charmed (with Mind Blank)'])
    expect(m.traits[0].usage).toBe('3/Day (4/Day in Lair)')
    expect(m.xpInLair).toBe(7200)
    expect(m.legendaryActions).toHaveLength(1)
  })

  test('shape-shifter forms take the base creature initiative; other monsters do not', () => {
    const forms = [{ index: 'werewolf-human', name: 'Werewolf, Human Form' }]
    const wolf = toMonster({ ...goblinWarrior, index: 'werewolf-wolf', forms }, new Map([['werewolf', 4]]))
    expect(wolf).toMatchObject({ initiative: 4, initiativeSource: 'srd' })
    const boss = toMonster({ ...goblinWarrior, index: 'goblin-boss' }, new Map([['goblin', 9]]))
    expect(boss).toMatchObject({ initiative: 2, initiativeSource: 'dex' })
  })

  test('spell lists from the structured field are written into the description', () => {
    const dragon = toMonster(
      {
        ...goblinWarrior,
        index: 'adult-red-dragon',
        actions: [
          {
            name: 'Spellcasting',
            desc: 'The dragon casts one of the following spells (spell save DC 20):',
            spellcasting: {
              spells: [
                { index: 'command', name: 'Command', level: 2, usage: { type: 'at will' } },
                { index: 'detect-magic', name: 'Detect Magic', level: 1, usage: { type: 'at will' } },
                { index: 'fireball', name: 'Fireball', level: 4, usage: { type: 'per day', times: 1 } },
                { index: 'scrying', name: 'Scrying', level: 5, usage: { type: 'per day', times: 1 } },
              ],
            },
          },
          {
            name: 'Mirror Image',
            desc: 'The cloaker casts the Mirror Image spell.',
            spellcasting: { spells: [{ index: 'mirror-image', name: 'Mirror Image', level: 2 }] },
          },
        ],
      },
      new Map(),
      new Map([['command', 1], ['detect-magic', 1], ['fireball', 3], ['scrying', 5], ['mirror-image', 2]]),
    )
    expect(dragon.actions[0].desc).toBe(
      'The dragon casts one of the following spells (spell save DC 20):\n' +
        'At Will: Command (level 2 version), Detect Magic\n' +
        '1/Day Each: Fireball (level 4 version), Scrying',
    )
    expect(dragon.actions[1].desc).toBe('The cloaker casts the Mirror Image spell.')
  })
})

describe('formatters', () => {
  test('usage', () => {
    expect(formatUsage({ type: 'recharge on roll', dice: '1d6', min_value: 5 }, 'x')).toBe('Recharge 5–6')
    expect(formatUsage({ type: 'recharge on roll', dice: '1d6', min_value: 6 }, 'x')).toBe('Recharge 6')
    expect(formatUsage({ type: 'recharge after rest', rest_types: ['short', 'long'] }, 'x')).toBe(
      'Recharges after a Short or Long Rest',
    )
    expect(() => formatUsage({ type: 'per fortnight' }, 'x')).toThrow(/unknown usage/)
  })

  test('speed and senses', () => {
    expect(formatSpeed({ walk: '10 ft.', fly: '90 ft.', hover: true })).toBe('10 ft., Fly 90 ft. (hover)')
    expect(formatSenses({ truesight: '120 ft.', blindsight: '10 ft.', passive_perception: 19 })).toBe(
      'Blindsight 10 ft., Truesight 120 ft.',
    )
  })
})

test('toSpell and toMagicItem flatten text and drop empty optionals', () => {
  const s = toSpell({
    index: 'acid-arrow',
    name: 'Acid Arrow',
    level: 2,
    school: { index: 'evocation', name: 'Evocation' },
    classes: [{ index: 'wizard', name: 'Wizard' }],
    casting_time: 'Action',
    ritual: false,
    range: '90 feet',
    components: ['V', 'S', 'M'],
    material: 'powdered rhubarb leaf',
    duration: 'Instantaneous',
    concentration: false,
    description: 'A shimmering green arrow streaks toward a target.',
    higher_level: '',
  })
  expect(s).toMatchObject({ school: 'Evocation', classes: ['Wizard'], material: 'powdered rhubarb leaf' })
  expect('higherLevel' in s).toBe(false)

  const i = toMagicItem({
    index: 'adamantine-armor',
    name: 'Adamantine Armor',
    equipment_category: { index: 'armor', name: 'Armor' },
    rarity: { name: 'Uncommon' },
    attunement: false,
    variant: false,
    desc: ['Armor (Any Medium or Heavy)', 'Critical Hits against you become normal hits.'],
  })
  expect(i.description).toBe('Armor (Any Medium or Heavy)\n\nCritical Hits against you become normal hits.')
})

test('problems flags missing required fields', () => {
  expect(problems('spell', { id: 'x', name: '' }, ['id', 'name', 'level'])).toEqual([
    'spell x: missing name',
    'spell x: missing level',
  ])
})
