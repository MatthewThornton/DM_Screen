import { ActionIcon, Badge, Button, Card, Group, Progress, Table, Text, Title } from '@mantine/core'
import { IconChevronRight, IconSword } from '@tabler/icons-react'
import { useState } from 'react'

interface Combatant {
  name: string
  initiative: number
  hp: number
  maxHp: number
  ac: number
  isPlayer: boolean
}

const COMBATANTS: Combatant[] = [
  { name: 'Thalia Brightwood', initiative: 21, hp: 34, maxHp: 38, ac: 16, isPlayer: true },
  { name: 'Bog Lurker', initiative: 17, hp: 41, maxHp: 59, ac: 13, isPlayer: false },
  { name: 'Grimm Ironhand', initiative: 14, hp: 12, maxHp: 45, ac: 18, isPlayer: true },
  { name: 'Mire Hound #1', initiative: 11, hp: 9, maxHp: 22, ac: 12, isPlayer: false },
  { name: 'Ves the Quiet', initiative: 8, hp: 27, maxHp: 27, ac: 14, isPlayer: true },
]

function hpColor(ratio: number) {
  if (ratio > 0.6) return 'green'
  if (ratio > 0.3) return 'yellow'
  return 'crimson'
}

export function InitiativeTracker() {
  const [turn, setTurn] = useState(0)
  const [round, setRound] = useState(1)

  const next = () => {
    if (turn + 1 >= COMBATANTS.length) {
      setTurn(0)
      setRound((r) => r + 1)
    } else {
      setTurn(turn + 1)
    }
  }

  return (
    <Card h="100%">
      <Group justify="space-between" mb="sm">
        <Title order={4} className="section-title">
          <Group gap={6}>
            <IconSword size={18} /> Initiative
          </Group>
        </Title>
        <Group gap="xs">
          <Badge variant="outline" color="gold">
            Round {round}
          </Badge>
          <Button size="xs" rightSection={<IconChevronRight size={14} />} onClick={next}>
            Next turn
          </Button>
        </Group>
      </Group>

      <Table verticalSpacing={6} highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={40}>Init</Table.Th>
            <Table.Th>Name</Table.Th>
            <Table.Th w={50}>AC</Table.Th>
            <Table.Th w={140}>HP</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {COMBATANTS.map((c, i) => {
            const ratio = c.hp / c.maxHp
            const active = i === turn
            return (
              <Table.Tr
                key={c.name}
                bg={active ? 'rgba(156, 12, 26, 0.25)' : undefined}
                style={{ borderLeft: active ? '3px solid var(--mantine-color-crimson-6)' : '3px solid transparent' }}
              >
                <Table.Td>
                  <Text fw={700}>{c.initiative}</Text>
                </Table.Td>
                <Table.Td>
                  <Group gap={6}>
                    <Text fw={active ? 700 : 500} c={c.isPlayer ? undefined : 'crimson.3'}>
                      {c.name}
                    </Text>
                    {!c.isPlayer && (
                      <Badge size="xs" variant="light" color="crimson">
                        foe
                      </Badge>
                    )}
                  </Group>
                </Table.Td>
                <Table.Td>{c.ac}</Table.Td>
                <Table.Td>
                  <Text size="xs" mb={2}>
                    {c.hp} / {c.maxHp}
                  </Text>
                  <Progress value={ratio * 100} color={hpColor(ratio)} size="sm" />
                </Table.Td>
              </Table.Tr>
            )
          })}
        </Table.Tbody>
      </Table>
      <Group justify="flex-end" mt="xs">
        <ActionIcon variant="subtle" color="gray" aria-label="More" size="sm">
          …
        </ActionIcon>
      </Group>
    </Card>
  )
}
