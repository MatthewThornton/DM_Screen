import { ActionIcon, AppShell, Badge, Group, Menu, Text, TextInput, Title } from '@mantine/core'
import { useLocalStorage } from '@mantine/hooks'
import { IconLayoutGrid, IconSearch, IconSettings, IconShieldHalfFilled } from '@tabler/icons-react'
import { useMemo } from 'react'
import { srdMeta } from './data/srd'
import { DICE_OVERLAY_ID } from './dice/diceBox'
import { DEFAULT_LAYOUT, LAYOUT_STORAGE_KEY, normalizeLayout, type Layout, type WidgetId } from './layout/layout'
import { WidgetBoard, type WidgetDef } from './layout/WidgetBoard'
import { PartyProvider } from './party/PartyProvider'
import { SelectedMonsterProvider } from './state/selectedMonster'
import { ActionRules } from './widgets/ActionRules'
import { Conditions } from './widgets/Conditions'
import { DiceRoller } from './widgets/DiceRoller'
import { MagicRules } from './widgets/MagicRules'
import { MobAttacks } from './widgets/MobAttacks'
import { PartySetup } from './widgets/PartySetup'
import { SessionNotes } from './widgets/SessionNotes'
import { StatBlock } from './widgets/StatBlock'

const WIDGETS: Record<WidgetId, WidgetDef> = {
  dice: { label: 'Dice', render: () => <DiceRoller /> },
  statblock: { label: 'Stat Block', render: () => <StatBlock /> },
  magic: { label: 'Magic Rules', render: () => <MagicRules /> },
  actions: { label: 'Action Rules', render: () => <ActionRules /> },
  conditions: { label: 'Conditions', render: () => <Conditions /> },
  notes: { label: 'Session Notes', render: () => <SessionNotes /> },
  mob: { label: 'Mob Attacks', render: () => <MobAttacks /> },
  party: { label: 'Party Setup', render: () => <PartySetup /> },
}

function App() {
  const [storedLayout, setStoredLayout] = useLocalStorage<unknown>({
    key: LAYOUT_STORAGE_KEY,
    defaultValue: DEFAULT_LAYOUT,
    getInitialValueInEffect: false,
  })
  const layout = useMemo(() => normalizeLayout(storedLayout), [storedLayout])
  const setLayout = (next: Layout) => setStoredLayout(next)

  return (
    <PartyProvider>
      <SelectedMonsterProvider initial="aboleth">
        <AppShell header={{ height: 60 }} padding="md">
          <AppShell.Header
            style={{
              background: 'linear-gradient(90deg, var(--mantine-color-dark-9), var(--mantine-color-crimson-9))',
              borderBottom: '1px solid var(--mantine-color-crimson-8)',
            }}
          >
            <Group h="100%" px="md" justify="space-between">
              <Group gap="xs">
                <IconShieldHalfFilled size={28} color="var(--mantine-color-gold-4)" />
                <Title order={1} size="h3" c="gold.3">
                  DM Screen
                </Title>
                <Badge variant="light" color="gold" ml="xs">
                  Session 12
                </Badge>
              </Group>
              <Group gap="sm">
                <TextInput
                  placeholder="Search monsters, spells, rules…"
                  leftSection={<IconSearch size={16} />}
                  w={300}
                  visibleFrom="sm"
                />
                <Menu position="bottom-end" withinPortal>
                  <Menu.Target>
                    <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Settings">
                      <IconSettings size={20} />
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>Layout</Menu.Label>
                    <Menu.Item leftSection={<IconLayoutGrid size={14} />} onClick={() => setLayout(DEFAULT_LAYOUT)}>
                      Reset widget layout
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            </Group>
          </AppShell.Header>

          <AppShell.Main>
            <WidgetBoard layout={layout} onChange={setLayout} widgets={WIDGETS} />
            <Text component="footer" size="xs" c="dimmed" ta="center" mt="xl" mb="xs" maw={900} mx="auto">
              Drag a widget by the grip on its top edge to move it; the layout is saved in this browser.
              <br />
              {srdMeta.attribution}
            </Text>
          </AppShell.Main>
          {/* 3D dice roll across the whole screen (see src/dice/diceBox.ts). */}
          <div id={DICE_OVERLAY_ID} />
        </AppShell>
      </SelectedMonsterProvider>
    </PartyProvider>
  )
}

export default App
