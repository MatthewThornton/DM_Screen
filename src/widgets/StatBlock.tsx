import { Accordion, Alert, Badge, Card, Divider, Group, Select, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { useMemo } from 'react'
import { RichText } from '../components/RichText'
import { loadMonsters, type Ability, type Monster, type StatBlockEntry } from '../data/srd'
import { useSrd } from '../data/srd/useSrd'
import { useSelectedMonster } from '../state/selectedMonster'
import {
  crLine,
  formatCr,
  immunitiesLine,
  initiativeLine,
  modifier,
  sensesLine,
  signed,
  skillsLine,
} from './statBlockFormat'

const ABILITIES: { key: Ability; label: string }[] = [
  { key: 'str', label: 'STR' },
  { key: 'dex', label: 'DEX' },
  { key: 'con', label: 'CON' },
  { key: 'int', label: 'INT' },
  { key: 'wis', label: 'WIS' },
  { key: 'cha', label: 'CHA' },
]

function Property({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <Text size="sm">
      <Text span fw={700} c="crimson.3">
        {label}
      </Text>{' '}
      {value}
    </Text>
  )
}

const rule = <Divider my="xs" color="crimson.8" size="sm" />

function Entries({ value, label, entries }: { value: string; label: string; entries: StatBlockEntry[] }) {
  if (!entries.length) return null
  return (
    <Accordion.Item value={value}>
      <Accordion.Control>
        {label}{' '}
        <Text span size="xs" c="dimmed">
          ({entries.length})
        </Text>
      </Accordion.Control>
      <Accordion.Panel>
        {entries.map((e) => (
          <RichText key={e.name} text={e.desc} lead={e.usage ? `${e.name} (${e.usage}).` : `${e.name}.`} />
        ))}
      </Accordion.Panel>
    </Accordion.Item>
  )
}

function MonsterBlock({ m }: { m: Monster }) {
  return (
    <>
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Title order={3} c="crimson.4">
            {m.name}
          </Title>
          <Text size="sm" fs="italic" c="dimmed">
            {m.size} {m.type}, {m.alignment}
          </Text>
        </div>
        <Badge color="gold" variant="filled" c="dark.9" style={{ flexShrink: 0 }}>
          CR {formatCr(m.cr)}
        </Badge>
      </Group>

      {rule}
      <Stack gap={2}>
        <Group gap="lg">
          <Property label="AC" value={m.acNote ? `${m.ac} (${m.acNote})` : String(m.ac)} />
          <Property label="Initiative" value={initiativeLine(m)} />
        </Group>
        <Property label="HP" value={`${m.hp} (${m.hpFormula})`} />
        <Property label="Speed" value={m.speed} />
      </Stack>
      {rule}

      <SimpleGrid cols={6} spacing={4}>
        {ABILITIES.map(({ key, label }) => {
          const score = m.abilities[key]
          const save = m.saves[key] ?? modifier(score)
          return (
            <Stack key={key} gap={0} align="center">
              <Text size="xs" fw={700} c="crimson.3">
                {label}
              </Text>
              <Text size="sm" fw={600}>
                {score}
              </Text>
              <Text size="xs" c="dimmed">
                {signed(modifier(score))} / {signed(save)}
              </Text>
            </Stack>
          )
        })}
      </SimpleGrid>
      <Text size="xs" c="dimmed" ta="center" mt={2}>
        score · modifier / save
      </Text>

      {rule}
      <Stack gap={2}>
        <Property label="Skills" value={skillsLine(m)} />
        <Property label="Vulnerabilities" value={m.vulnerabilities.join(', ')} />
        <Property label="Resistances" value={m.resistances.join(', ')} />
        <Property label="Immunities" value={immunitiesLine(m)} />
        <Property label="Gear" value={m.gear} />
        <Property label="Senses" value={sensesLine(m)} />
        <Property label="Languages" value={m.languages || 'None'} />
        <Property label="CR" value={crLine(m)} />
      </Stack>

      <Accordion mt="sm" variant="separated" multiple defaultValue={['actions']}>
        <Entries value="traits" label="Traits" entries={m.traits} />
        <Entries value="actions" label="Actions" entries={m.actions} />
        <Entries value="bonus" label="Bonus Actions" entries={m.bonusActions} />
        <Entries value="reactions" label="Reactions" entries={m.reactions} />
        <Entries value="legendary" label="Legendary Actions" entries={m.legendaryActions} />
      </Accordion>
    </>
  )
}

export function StatBlock() {
  const { data: monsters, error } = useSrd(loadMonsters)
  const { monsterId: id, setMonsterId: setId } = useSelectedMonster()

  const options = useMemo(
    () =>
      (monsters ?? [])
        .map((m) => ({ value: m.id, label: `${m.name} (CR ${formatCr(m.cr)})` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [monsters],
  )
  const monster = monsters?.find((m) => m.id === id)

  return (
    <Card h="100%">
      <Select
        mb="sm"
        size="xs"
        searchable
        selectFirstOptionOnChange
        limit={50}
        placeholder="Find a monster…"
        nothingFoundMessage="No SRD monster by that name"
        leftSection={<IconSearch size={14} />}
        data={options}
        value={id}
        onChange={setId}
        disabled={!monsters}
        aria-label="Monster"
      />
      {error && (
        <Alert color="crimson" title="Couldn't load monsters">
          {error.message}
        </Alert>
      )}
      {!monsters && !error && (
        <Stack gap="xs">
          <Skeleton h={28} w="60%" />
          <Skeleton h={14} w="40%" />
          <Skeleton h={160} />
        </Stack>
      )}
      {monster && <MonsterBlock m={monster} />}
    </Card>
  )
}
