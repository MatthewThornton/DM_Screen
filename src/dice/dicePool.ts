// A pool of dice built by clicking die buttons: three clicks on d4 = 3d4.
// Pure functions so they can be tested without a browser.

export const DICE = [4, 6, 8, 10, 12, 20, 100] as const
export type Die = (typeof DICE)[number]
export type Pool = Partial<Record<Die, number>>

export const MAX_PER_DIE = 20

export interface RolledGroup {
  sides: number
  rolls: number[]
}

export const poolSize = (pool: Pool) => DICE.reduce((n, d) => n + (pool[d] ?? 0), 0)

export const addDie = (pool: Pool, die: Die): Pool => ({ ...pool, [die]: Math.min((pool[die] ?? 0) + 1, MAX_PER_DIE) })

export function removeDie(pool: Pool, die: Die): Pool {
  const next = { ...pool }
  const n = (next[die] ?? 0) - 1
  if (n > 0) next[die] = n
  else delete next[die]
  return next
}

/** ["3d4", "1d6"] in die order: the notation dice-box takes. */
export const poolNotations = (pool: Pool) => DICE.filter((d) => pool[d]).map((d) => `${pool[d]}d${d}`)

/** "3d4 + 1d6 + 2", or "" when the pool is empty. */
export function formatExpression(pool: Pool, modifier: number) {
  const dice = poolNotations(pool).join(' + ')
  if (!dice) return ''
  if (modifier === 0) return dice
  return `${dice} ${modifier > 0 ? '+' : '−'} ${Math.abs(modifier)}`
}

/** Rolls the pool without 3D dice (fallback, or when 3D is switched off). */
export function rollPool(pool: Pool, random: () => number = Math.random): RolledGroup[] {
  return DICE.filter((d) => pool[d]).map((sides) => ({
    sides,
    rolls: Array.from({ length: pool[sides] ?? 0 }, () => 1 + Math.floor(random() * sides)),
  }))
}

export const totalOf = (groups: RolledGroup[], modifier: number) =>
  groups.reduce((sum, g) => sum + g.rolls.reduce((a, b) => a + b, 0), 0) + modifier
