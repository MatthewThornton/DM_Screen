import { Accordion, Badge, Card, Divider, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core'

// An original example creature, not taken from any published book.
const ABILITIES = [
  { name: 'STR', score: 16 },
  { name: 'DEX', score: 12 },
  { name: 'CON', score: 15 },
  { name: 'INT', score: 5 },
  { name: 'WIS', score: 13 },
  { name: 'CHA', score: 6 },
]

const mod = (score: number) => {
  const m = Math.floor((score - 10) / 2)
  return m >= 0 ? `+${m}` : `${m}`
}

function Property({ label, value }: { label: string; value: string }) {
  return (
    <Text size="sm">
      <Text span fw={700} c="crimson.3">
        {label}
      </Text>{' '}
      {value}
    </Text>
  )
}

export function StatBlock() {
  return (
    <Card h="100%">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={3} c="crimson.4">
            Bog Lurker
          </Title>
          <Text size="sm" fs="italic" c="dimmed">
            Large monstrosity, unaligned
          </Text>
        </div>
        <Badge color="gold" variant="filled" c="dark.9">
          CR 3
        </Badge>
      </Group>

      <Divider my="xs" color="crimson.8" size="sm" />
      <Stack gap={2}>
        <Property label="Armor Class" value="13 (natural armor)" />
        <Property label="Hit Points" value="59 (7d10 + 21)" />
        <Property label="Speed" value="20 ft., swim 40 ft." />
      </Stack>
      <Divider my="xs" color="crimson.8" size="sm" />

      <SimpleGrid cols={6} spacing={4}>
        {ABILITIES.map((a) => (
          <Stack key={a.name} gap={0} align="center">
            <Text size="xs" fw={700} c="crimson.3">
              {a.name}
            </Text>
            <Text size="sm">
              {a.score} ({mod(a.score)})
            </Text>
          </Stack>
        ))}
      </SimpleGrid>

      <Divider my="xs" color="crimson.8" size="sm" />
      <Stack gap={2}>
        <Property label="Skills" value="Stealth +5, Perception +3" />
        <Property label="Senses" value="darkvision 60 ft., passive Perception 13" />
        <Property label="Languages" value="—" />
      </Stack>

      <Accordion mt="sm" variant="separated" defaultValue="actions">
        <Accordion.Item value="traits">
          <Accordion.Control>Traits</Accordion.Control>
          <Accordion.Panel>
            <Text size="sm">
              <b>Murk Camouflage.</b> While submerged in muddy water, the lurker has advantage on Stealth checks.
            </Text>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="actions">
          <Accordion.Control>Actions</Accordion.Control>
          <Accordion.Panel>
            <Stack gap="xs">
              <Text size="sm">
                <b>Multiattack.</b> The lurker makes one Bite and one Tendril attack.
              </Text>
              <Text size="sm">
                <b>Bite.</b> <i>Melee Weapon Attack:</i> +5 to hit, reach 5 ft. <i>Hit:</i> 12 (2d8 + 3) piercing.
              </Text>
              <Text size="sm">
                <b>Tendril.</b> <i>Melee Weapon Attack:</i> +5 to hit, reach 10 ft. <i>Hit:</i> 7 (1d8 + 3)
                bludgeoning, and the target is grappled (escape DC 13).
              </Text>
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </Card>
  )
}
