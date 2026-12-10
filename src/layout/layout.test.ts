import { expect, test } from 'vitest'
import { DEFAULT_LAYOUT, findColumn, moveWidget, normalizeLayout, WIDGET_IDS } from './layout'

const all = (l: ReturnType<typeof normalizeLayout>) => [...l.left, ...l.right, ...l.bottom].sort()

test('default layout survives normalizing and holds every widget once', () => {
  expect(normalizeLayout(DEFAULT_LAYOUT)).toEqual(DEFAULT_LAYOUT)
  expect(all(DEFAULT_LAYOUT)).toEqual([...WIDGET_IDS].sort())
})

test('bad saved layouts are repaired', () => {
  expect(normalizeLayout(null)).toEqual(DEFAULT_LAYOUT)
  const l = normalizeLayout({ left: ['mob', 'mob', 'ghost'], right: 'nope' })
  expect(l.left).toEqual(['mob', 'dice', 'statblock'])
  expect(all(l)).toEqual([...WIDGET_IDS].sort())
})

test('reorder within a column', () => {
  const l = moveWidget(DEFAULT_LAYOUT, 'notes', 'magic')
  expect(l.right).toEqual(['notes', 'magic', 'actions', 'conditions'])
  expect(moveWidget(DEFAULT_LAYOUT, 'magic', 'notes', true).right).toEqual(['actions', 'conditions', 'notes', 'magic'])
})

test('move to another column, before a widget or onto the column itself', () => {
  const before = moveWidget(DEFAULT_LAYOUT, 'mob', 'statblock')
  expect(before.left).toEqual(['dice', 'mob', 'statblock'])
  expect(before.bottom).toEqual(['party'])
  const onColumn = moveWidget(DEFAULT_LAYOUT, 'dice', 'bottom')
  expect(onColumn.bottom).toEqual(['mob', 'party', 'dice'])
  expect(onColumn.left).toEqual(['statblock'])
})

test('no-op moves return the same layout', () => {
  expect(moveWidget(DEFAULT_LAYOUT, 'dice', 'dice')).toBe(DEFAULT_LAYOUT)
  expect(moveWidget(DEFAULT_LAYOUT, 'statblock', 'left')).toBe(DEFAULT_LAYOUT) // already last in left
  expect(findColumn(DEFAULT_LAYOUT, 'party')).toBe('bottom')
})
