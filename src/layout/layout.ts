// Where each widget sits on the page. Saved in localStorage; pure helpers so they can be tested.

export const COLUMNS = ['left', 'right', 'bottom'] as const
export type ColumnId = (typeof COLUMNS)[number]

export const WIDGET_IDS = ['dice', 'statblock', 'magic', 'actions', 'conditions', 'notes', 'mob', 'party'] as const
export type WidgetId = (typeof WIDGET_IDS)[number]

export type Layout = Record<ColumnId, WidgetId[]>

export const LAYOUT_STORAGE_KEY = 'dm-screen:layout'

export const DEFAULT_LAYOUT: Layout = {
  left: ['dice', 'statblock'],
  right: ['magic', 'actions', 'conditions', 'notes'],
  bottom: ['mob', 'party'],
}

const isWidget = (v: unknown): v is WidgetId => typeof v === 'string' && (WIDGET_IDS as readonly string[]).includes(v)
export const isColumn = (v: unknown): v is ColumnId => typeof v === 'string' && (COLUMNS as readonly string[]).includes(v)

/**
 * Cleans a saved layout: unknown widgets are dropped, duplicates removed, and any widget missing from it
 * (e.g. a new one added in an update) goes back to its default column.
 */
export function normalizeLayout(raw: unknown): Layout {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const seen = new Set<WidgetId>()
  const layout = {} as Layout
  for (const col of COLUMNS) {
    const list = Array.isArray(r[col]) ? (r[col] as unknown[]) : []
    layout[col] = list.filter((id): id is WidgetId => isWidget(id) && !seen.has(id) && (seen.add(id), true))
  }
  for (const col of COLUMNS) {
    for (const id of DEFAULT_LAYOUT[col]) if (!seen.has(id)) layout[col].push(id)
  }
  return layout
}

export function findColumn(layout: Layout, id: string): ColumnId | undefined {
  if (isColumn(id)) return id
  return COLUMNS.find((c) => (layout[c] as string[]).includes(id))
}

/**
 * Moves `active` to where `over` is: before/after another widget (in any column), or to the end of a column
 * when `over` is the column itself. Returns the same object when nothing changes.
 */
export function moveWidget(layout: Layout, active: string, over: string, placeAfter = false): Layout {
  if (!isWidget(active) || active === over) return layout
  const from = findColumn(layout, active)
  const to = findColumn(layout, over)
  if (!from || !to) return layout

  const next: Layout = { ...layout, [from]: layout[from].filter((id) => id !== active) }
  const target = from === to ? next[from] : [...layout[to]]
  let index = isColumn(over) ? target.length : target.indexOf(over as WidgetId)
  if (index < 0) index = target.length
  else if (!isColumn(over) && placeAfter) index += 1
  target.splice(index, 0, active)
  next[to] = target

  const same = COLUMNS.every((c) => next[c].length === layout[c].length && next[c].every((id, i) => id === layout[c][i]))
  return same ? layout : next
}
