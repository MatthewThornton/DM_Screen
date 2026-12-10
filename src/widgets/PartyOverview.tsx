import { ActionIcon, Avatar, Card, Group, RingProgress, SimpleGrid, Stack, Text, Title, Tooltip } from '@mantine/core'
import { IconExternalLink, IconEye, IconShield, IconUsers } from '@tabler/icons-react'
import { useParty } from '../party/PartyProvider'
import { AVATAR_COLORS } from './PartySetup'

const hpColor = (pct: number) => (pct > 60 ? 'green' : pct > 30 ? 'yellow' : 'crimson')

export function PartyOverview() {
  const { party } = useParty()

  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconUsers size={18} /> Party
        </Group>
      </Title>
      {party.length === 0 && (
        <Text size="sm" c="dimmed" ta="center" py="md">
          Add characters in Party Setup.
        </Text>
      )}
      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
        {party.map((p, i) => {
          const pct = (p.hpCurrent / p.hpMax) * 100
          return (
            <Stack key={p.id} align="center" gap={4}>
              <RingProgress
                size={84}
                thickness={6}
                roundCaps
                sections={[{ value: pct, color: hpColor(pct) }]}
                label={
                  <Avatar color={AVATAR_COLORS[i % AVATAR_COLORS.length]} radius="xl" mx="auto" size={56}>
                    {p.name.charAt(0).toUpperCase()}
                  </Avatar>
                }
              />
              <Group gap={2} wrap="nowrap" maw="100%">
                <Text ff="heading" fw={700} size="sm" truncate>
                  {p.name}
                </Text>
                {p.sheetUrl && (
                  <Tooltip label="Open D&D Beyond sheet">
                    <ActionIcon component="a" href={p.sheetUrl} target="_blank" rel="noopener noreferrer" variant="transparent" color="gray" size="xs" aria-label={`Open ${p.name}'s sheet`}>
                      <IconExternalLink size={12} />
                    </ActionIcon>
                  </Tooltip>
                )}
              </Group>
              <Text size="xs" c="dimmed" truncate maw="100%">
                {[p.className && `${p.className} ${p.level}`, p.subclass].filter(Boolean).join(' · ') || `Level ${p.level}`}
              </Text>
              <Group gap={10}>
                <Tooltip label="Hit points">
                  <Text size="xs">
                    ❤ {p.hpCurrent}/{p.hpMax}
                    {p.hpTemp > 0 && (
                      <Text span c="blue.4">
                        {' '}
                        +{p.hpTemp}
                      </Text>
                    )}
                  </Text>
                </Tooltip>
                <Tooltip label="Armor class">
                  <Group gap={2}>
                    <IconShield size={12} />
                    <Text size="xs">{p.ac}</Text>
                  </Group>
                </Tooltip>
                <Tooltip label="Passive Perception">
                  <Group gap={2}>
                    <IconEye size={12} />
                    <Text size="xs">{p.passivePerception}</Text>
                  </Group>
                </Tooltip>
              </Group>
            </Stack>
          )
        })}
      </SimpleGrid>
    </Card>
  )
}
