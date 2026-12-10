import { Avatar, Card, Group, RingProgress, SimpleGrid, Stack, Text, Title, Tooltip } from '@mantine/core'
import { IconShield, IconUsers } from '@tabler/icons-react'

const PARTY = [
  { name: 'Thalia', cls: 'Ranger 5', hp: 34, maxHp: 38, ac: 16, pp: 15, color: 'green' },
  { name: 'Grimm', cls: 'Fighter 5', hp: 12, maxHp: 45, ac: 18, pp: 11, color: 'crimson' },
  { name: 'Ves', cls: 'Warlock 5', hp: 27, maxHp: 27, ac: 14, pp: 12, color: 'grape' },
  { name: 'Orrin', cls: 'Cleric 5', hp: 30, maxHp: 36, ac: 17, pp: 14, color: 'gold' },
]

export function PartyOverview() {
  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconUsers size={18} /> Party
        </Group>
      </Title>
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
        {PARTY.map((p) => {
          const pct = (p.hp / p.maxHp) * 100
          return (
            <Stack key={p.name} align="center" gap={4}>
              <RingProgress
                size={84}
                thickness={6}
                roundCaps
                sections={[{ value: pct, color: pct > 60 ? 'green' : pct > 30 ? 'yellow' : 'crimson' }]}
                label={
                  <Avatar color={p.color} radius="xl" mx="auto" size={56}>
                    {p.name[0]}
                  </Avatar>
                }
              />
              <Text ff="heading" fw={700} size="sm">
                {p.name}
              </Text>
              <Text size="xs" c="dimmed">
                {p.cls}
              </Text>
              <Group gap={10}>
                <Tooltip label="Hit points">
                  <Text size="xs">
                    ❤ {p.hp}/{p.maxHp}
                  </Text>
                </Tooltip>
                <Tooltip label="Armor class">
                  <Group gap={2}>
                    <IconShield size={12} />
                    <Text size="xs">{p.ac}</Text>
                  </Group>
                </Tooltip>
                <Tooltip label="Passive Perception">
                  <Text size="xs">👁 {p.pp}</Text>
                </Tooltip>
              </Group>
            </Stack>
          )
        })}
      </SimpleGrid>
    </Card>
  )
}
