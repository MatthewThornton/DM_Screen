// Typed access to the bundled SRD 5.2.1 snapshot.
// Each category is loaded on first use (its own chunk), so the app shell stays small.

import type { Condition, MagicItem, Monster, Spell, SrdMeta } from './types'
import meta from './meta.json'

export type * from './types'

export const srdMeta = meta as SrdMeta

const once = <T>(load: () => Promise<{ default: unknown }>) => {
  let p: Promise<T> | undefined
  return () => (p ??= load().then((m) => m.default as T))
}

export const loadMonsters = once<Monster[]>(() => import('./monsters.json'))
export const loadSpells = once<Spell[]>(() => import('./spells.json'))
export const loadConditions = once<Condition[]>(() => import('./conditions.json'))
export const loadMagicItems = once<MagicItem[]>(() => import('./magic-items.json'))
