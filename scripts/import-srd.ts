// Imports the 2024 rules (SRD 5.2.1) into src/data/srd/*.json.
//
//   npm run import:srd
//
// Sources:
//   - 5e-bits/5e-srd-api, pinned to one commit: monsters, spells, conditions, magic items.
//   - Open5e API (live): each monster's printed initiative bonus, which the 5e-bits data lacks.
//
// Everything is fetched and validated first; nothing is written unless every check passes.

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SrdMeta } from '../src/data/srd/types.ts'
import {
  byId,
  problems,
  REQUIRED,
  toCondition,
  toMagicItem,
  toMonster,
  toSpell,
  type RawCondition,
  type RawMagicItem,
  type RawMonster,
  type RawSpell,
} from './srd/transform.ts'

const FIVE_E_BITS_COMMIT = '329763f57a6991391fd063aec7a42737b9042878'
const FIVE_E_BITS_BASE = `https://raw.githubusercontent.com/5e-bits/5e-srd-api/${FIVE_E_BITS_COMMIT}/packages/5e-database/src/2024/en`
const OPEN5E_CREATURES =
  'https://api.open5e.com/v2/creatures/?document__key=srd-2024&fields=key,initiative_bonus&limit=100&format=json'

// SRD 5.2.1 attribution statement, copied from a transcription of the SRD's legal page
// (https://rules.omnisgm.com/en/dnd/srd-5.2/legal/). Check against the official PDF
// (https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf). Do not paraphrase.
const ATTRIBUTION =
  'This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, ' +
  'available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 ' +
  'International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'srd')

// Below these, something upstream has broken (measured: 341 / 339 / 15 / 277).
const MIN_COUNTS = { monsters: 300, spells: 300, conditions: 15, magicItems: 250 }

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status} ${res.statusText}`)
  return (await res.json()) as T
}

const fiveEBits = <T>(file: string) => getJson<T[]>(`${FIVE_E_BITS_BASE}/5e-SRD-${file}.json`)

async function fetchInitiative(): Promise<Map<string, number>> {
  const map = new Map<string, number>()
  let url: string | null = OPEN5E_CREATURES
  while (url) {
    const page: { next: string | null; results: { key: string; initiative_bonus: number | null }[] } =
      await getJson(url)
    for (const c of page.results) {
      if (typeof c.initiative_bonus === 'number') map.set(c.key.replace(/^srd-2024_/, ''), c.initiative_bonus)
    }
    url = page.next
  }
  return map
}

async function main() {
  console.log(`Fetching 5e-bits data @ ${FIVE_E_BITS_COMMIT.slice(0, 7)} and Open5e initiative…`)
  const [rawMonsters, rawSpells, rawConditions, rawItems, initiative] = await Promise.all([
    fiveEBits<RawMonster>('Monsters'),
    fiveEBits<RawSpell>('Spells'),
    fiveEBits<RawCondition>('Conditions'),
    fiveEBits<RawMagicItem>('Magic-Items'),
    fetchInitiative(),
  ])

  const spells = rawSpells.map(toSpell).sort(byId)
  const spellLevels = new Map(spells.map((s) => [s.id, s.level]))
  const monsters = rawMonsters.map((m) => toMonster(m, initiative, spellLevels)).sort(byId)
  const conditions = rawConditions.map(toCondition).sort(byId)
  const magicItems = rawItems.map(toMagicItem).sort(byId)

  const errors = [
    ...monsters.flatMap((r) => problems('monster', r, REQUIRED.monster)),
    ...spells.flatMap((r) => problems('spell', r, REQUIRED.spell)),
    ...conditions.flatMap((r) => problems('condition', r, REQUIRED.condition)),
    ...magicItems.flatMap((r) => problems('magic item', r, REQUIRED.magicItem)),
  ]
  const counts = {
    monsters: monsters.length,
    spells: spells.length,
    conditions: conditions.length,
    magicItems: magicItems.length,
  }
  for (const [k, min] of Object.entries(MIN_COUNTS)) {
    const n = counts[k as keyof typeof counts]
    if (n < min) errors.push(`only ${n} ${k} (expected at least ${min})`)
  }
  for (const list of [monsters, spells, conditions, magicItems]) {
    const seen = new Set<string>()
    for (const r of list) {
      if (seen.has(r.id)) errors.push(`duplicate id ${r.id}`)
      seen.add(r.id)
    }
  }
  if (errors.length) {
    console.error(`Import failed with ${errors.length} problem(s); nothing was written:\n  ${errors.join('\n  ')}`)
    process.exit(1)
  }

  const dexFallback = monsters.filter((m) => m.initiativeSource === 'dex').map((m) => m.id)
  // Entries whose text stops at a colon: the 5e-bits data dropped the list that follows.
  const truncated = monsters.flatMap((m) =>
    [...m.traits, ...m.actions, ...m.bonusActions, ...m.reactions, ...m.legendaryActions]
      .filter((e) => e.desc.trimEnd().endsWith(':'))
      .map((e) => `${m.name} (${e.name})`),
  )
  // Open5e creatures with no monster of the same id, nor any form of it ("werewolf" -> "werewolf-wolf").
  const unmatched = [...initiative.keys()].filter(
    (k) => !monsters.some((m) => m.id === k || m.id.startsWith(`${k}-`)),
  )

  const meta: SrdMeta = {
    srdVersion: '5.2.1',
    attribution: ATTRIBUTION,
    importedAt: new Date().toISOString().slice(0, 10),
    sources: [
      {
        name: '5e-bits/5e-srd-api',
        url: `https://github.com/5e-bits/5e-srd-api/tree/${FIVE_E_BITS_COMMIT}/packages/5e-database/src/2024/en`,
        note: 'Monsters, spells, conditions and magic items. Pinned commit; MIT-licensed data project.',
      },
      {
        name: 'Open5e API',
        url: 'https://api.open5e.com/v2/creatures/?document__key=srd-2024',
        note: 'Printed initiative bonus per monster.',
      },
    ],
    counts,
    knownGaps: [
      'Data was reshaped for this app (fields renamed, URLs and images dropped). Text is unchanged, except that monster spell lists are rebuilt from the structured spellcasting data.',
      'Rules glossary is not included: the 5e-bits data has none. Open5e has 2024 rules sections (not yet evaluated).',
      'Legendary action uses per round (e.g. "3, or 4 in lair") are not in the source data.',
      ...(truncated.length
        ? [`Text cut short in the source data (ends with a colon, details missing): ${truncated.join('; ')}.`]
        : []),
      ...(unmatched.length
        ? [`In Open5e's SRD 5.2 list but missing from the 5e-bits data: ${unmatched.join(', ')}.`]
        : []),
      ...(dexFallback.length
        ? [`Initiative uses the DEX modifier for ${dexFallback.length} monster(s) Open5e lacks: ${dexFallback.join(', ')}.`]
        : []),
    ],
  }

  await mkdir(OUT_DIR, { recursive: true })
  const write = (file: string, data: unknown) => writeFile(join(OUT_DIR, file), JSON.stringify(data, null, 1) + '\n')
  await Promise.all([
    write('monsters.json', monsters),
    write('spells.json', spells),
    write('conditions.json', conditions),
    write('magic-items.json', magicItems),
    write('meta.json', meta),
  ])

  console.log(`Wrote ${OUT_DIR}`)
  console.log(`  ${counts.monsters} monsters, ${counts.spells} spells, ${counts.conditions} conditions, ${counts.magicItems} magic items`)
  console.log(`  initiative: ${counts.monsters - dexFallback.length} printed, ${dexFallback.length} DEX fallback`)
  if (unmatched.length) console.log(`  Missing from 5e-bits (in Open5e): ${unmatched.join(', ')}`)
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
