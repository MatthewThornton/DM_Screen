import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Grid, Group, Paper, Stack, Text, Tooltip, UnstyledButton } from '@mantine/core'
import { IconArrowsMaximize, IconArrowsMinimize, IconGripHorizontal } from '@tabler/icons-react'
import { useEffect, useState, type ReactNode } from 'react'
import { findColumn, moveWidget, type ColumnId, type Layout, type WidgetId } from './layout'

export interface WidgetDef {
  label: string
  render: () => ReactNode
}

/** Grid span per column: two columns side by side, then a full-width row. */
const COLUMN_SPAN: Record<ColumnId, { base: number; md: number }> = {
  left: { base: 12, md: 5 },
  right: { base: 12, md: 7 },
  bottom: { base: 12, md: 12 },
}

/** Above the header (100) but below Mantine dialogs (200) and dropdowns (300), so pop-ups still work. */
const FULL_SCREEN_Z = 150

function SortableWidget({
  id,
  label,
  expanded,
  onToggleExpand,
  children,
}: {
  id: WidgetId
  label: string
  expanded: boolean
  onToggleExpand: () => void
  children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled: expanded,
  })
  return (
    <div
      ref={setNodeRef}
      className={expanded ? 'widget-fullscreen' : undefined}
      style={
        expanded
          ? { position: 'fixed', inset: 0, zIndex: FULL_SCREEN_Z, overflow: 'auto', padding: 'var(--mantine-spacing-md)', background: 'var(--mantine-color-body)' }
          : { position: 'relative', transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }
      }
      role={expanded ? 'dialog' : undefined}
      aria-label={expanded ? `${label}, full screen` : undefined}
    >
      <Group
        gap={2}
        className="widget-handle"
        style={{
          position: expanded ? 'fixed' : 'absolute',
          top: expanded ? 'calc(var(--mantine-spacing-md) + 2px)' : 2,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: expanded ? FULL_SCREEN_Z + 1 : 2,
          borderRadius: 'var(--mantine-radius-sm)',
        }}
      >
        {!expanded && (
          <Tooltip label={`Drag to move ${label}`} openDelay={400} withArrow>
            <UnstyledButton
              ref={setActivatorNodeRef}
              {...attributes}
              {...listeners}
              aria-label={`Move ${label}`}
              px={8}
              style={{ cursor: isDragging ? 'grabbing' : 'grab', color: 'var(--mantine-color-dark-2)', touchAction: 'none', display: 'flex' }}
            >
              <IconGripHorizontal size={16} />
            </UnstyledButton>
          </Tooltip>
        )}
        <Tooltip label={expanded ? 'Exit full screen (Esc)' : `Full screen`} openDelay={400} withArrow>
          <UnstyledButton
            onClick={onToggleExpand}
            aria-label={expanded ? `Exit full screen` : `Show ${label} full screen`}
            px={6}
            style={{ color: expanded ? 'var(--mantine-color-gold-4)' : 'var(--mantine-color-dark-2)', display: 'flex' }}
          >
            {expanded ? <IconArrowsMinimize size={15} /> : <IconArrowsMaximize size={14} />}
          </UnstyledButton>
        </Tooltip>
      </Group>
      {children}
    </div>
  )
}

function Column({
  id,
  items,
  widgets,
  expandedId,
  onToggleExpand,
}: {
  id: ColumnId
  items: WidgetId[]
  widgets: Record<WidgetId, WidgetDef>
  expandedId: WidgetId | null
  onToggleExpand: (id: WidgetId) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <SortableContext id={id} items={items} strategy={verticalListSortingStrategy}>
      <Stack
        ref={setNodeRef}
        gap="md"
        mih={items.length ? undefined : 120}
        style={
          items.length
            ? undefined
            : {
                border: `2px dashed var(--mantine-color-${isOver ? 'crimson-6' : 'dark-4'})`,
                borderRadius: 'var(--mantine-radius-md)',
                alignItems: 'center',
                justifyContent: 'center',
              }
        }
      >
        {items.length === 0 && (
          <Text size="sm" c="dimmed">
            Drop a widget here
          </Text>
        )}
        {items.map((wid) => (
          <SortableWidget key={wid} id={wid} label={widgets[wid].label} expanded={expandedId === wid} onToggleExpand={() => onToggleExpand(wid)}>
            {widgets[wid].render()}
          </SortableWidget>
        ))}
      </Stack>
    </SortableContext>
  )
}

/** The page's widgets in three drop zones (left, right, full-width bottom), reordered by dragging their handles. */
export function WidgetBoard({
  layout,
  onChange,
  widgets,
}: {
  layout: Layout
  onChange: (next: Layout) => void
  widgets: Record<WidgetId, WidgetDef>
}) {
  const [activeId, setActiveId] = useState<WidgetId | null>(null)
  // The widget stays mounted while full screen (same component, same state); only its frame changes.
  const [expandedId, setExpandedId] = useState<WidgetId | null>(null)
  const toggleExpand = (id: WidgetId) => setExpandedId((cur) => (cur === id ? null : id))

  useEffect(() => {
    if (!expandedId) return
    const onKey = (e: KeyboardEvent) => {
      // Let open dialogs/dropdowns handle Esc first; only exit full screen when nothing else is open.
      if (e.key !== 'Escape') return
      // Mantine keeps closed dropdowns in the DOM, so only count ones that are actually showing.
      const popupOpen = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"], [role="listbox"]')].some(
        (el) => el.offsetParent !== null || el.getClientRects().length > 0,
      )
      if (!popupOpen) setExpandedId(null)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Capture phase: runs before Mantine closes a dropdown on the same Esc press, so we can see it was open.
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey, true)
    }
  }, [expandedId])
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // Crossing into another column moves the widget there right away, so the drop position previews live.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const from = findColumn(layout, String(active.id))
    const to = findColumn(layout, String(over.id))
    if (!from || !to || from === to) return
    const activeTop = active.rect.current.translated?.top ?? 0
    const below = activeTop > over.rect.top + over.rect.height / 2
    onChange(moveWidget(layout, String(active.id), String(over.id), below))
  }

  // Within a column: put it where it was dropped.
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)
    if (!over || active.id === over.id) return
    const col = findColumn(layout, String(active.id))
    if (!col || col !== findColumn(layout, String(over.id))) return
    const list = layout[col]
    const from = list.indexOf(active.id as WidgetId)
    const to = list.indexOf(over.id as WidgetId)
    onChange(moveWidget(layout, String(active.id), String(over.id), to > from))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={({ active }: DragStartEvent) => setActiveId(active.id as WidgetId)}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <Grid>
        {(Object.keys(COLUMN_SPAN) as ColumnId[]).map((col) => (
          <Grid.Col key={col} span={COLUMN_SPAN[col]}>
            <Column id={col} items={layout[col]} widgets={widgets} expandedId={expandedId} onToggleExpand={toggleExpand} />
          </Grid.Col>
        ))}
      </Grid>
      <DragOverlay dropAnimation={null}>
        {activeId && (
          <Paper withBorder shadow="xl" p="md" style={{ borderColor: 'var(--mantine-color-crimson-6)', cursor: 'grabbing' }}>
            <Text ff="heading" fw={700} c="gold.4">
              {widgets[activeId].label}
            </Text>
          </Paper>
        )}
      </DragOverlay>
    </DndContext>
  )
}
