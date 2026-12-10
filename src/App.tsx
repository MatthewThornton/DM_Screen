import { ActionIcon, AppShell, Badge, Grid, Group, Stack, Text, TextInput, Title } from '@mantine/core'
import { srdMeta } from './data/srd'
import { DICE_OVERLAY_ID } from './dice/diceBox'
import { PartyProvider } from './party/PartyProvider'
import { SelectedMonsterProvider } from './state/selectedMonster'
import { IconSearch, IconSettings, IconShieldHalfFilled } from '@tabler/icons-react'
import { ActionRules } from './widgets/ActionRules'
import { Conditions } from './widgets/Conditions'
import { DiceRoller } from './widgets/DiceRoller'
import { MagicRules } from './widgets/MagicRules'
import { MobAttacks } from './widgets/MobAttacks'
import { PartyOverview } from './widgets/PartyOverview'
import { PartySetup } from './widgets/PartySetup'
import { SessionNotes } from './widgets/SessionNotes'
import { StatBlock } from './widgets/StatBlock'

function App() {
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
            <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Settings">
              <IconSettings size={20} />
            </ActionIcon>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Grid>
          <Grid.Col span={{ base: 12, md: 5 }}>
            <Stack gap="md">
              <DiceRoller />
              <StatBlock />
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Grid>
              <Grid.Col span={12}>
                <PartyOverview />
              </Grid.Col>
              <Grid.Col span={12}>
                <MagicRules />
              </Grid.Col>
              <Grid.Col span={12}>
                <ActionRules />
              </Grid.Col>
              <Grid.Col span={{ base: 12, lg: 6 }}>
                <Conditions />
              </Grid.Col>
              <Grid.Col span={{ base: 12, lg: 6 }}>
                <SessionNotes />
              </Grid.Col>
              <Grid.Col span={12}>
                <PartySetup />
              </Grid.Col>
            </Grid>
          </Grid.Col>
          <Grid.Col span={12}>
            <MobAttacks />
          </Grid.Col>
        </Grid>
        <Text component="footer" size="xs" c="dimmed" ta="center" mt="xl" mb="xs" maw={900} mx="auto">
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
