import { Badge, Card, Group, HoverCard, Text, Title } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'

// Short paraphrased reminders, written for this app.
const CONDITIONS: { name: string; text: string }[] = [
  { name: 'Blinded', text: "Can't see. Its attacks have disadvantage; attacks against it have advantage." },
  { name: 'Charmed', text: "Can't attack the charmer. The charmer has advantage on social checks against it." },
  { name: 'Deafened', text: "Can't hear and automatically fails checks that rely on hearing." },
  { name: 'Frightened', text: "Disadvantage while the source is in sight; can't willingly move closer to it." },
  { name: 'Grappled', text: 'Speed becomes 0. Ends if the grappler is incapacitated or moved away.' },
  { name: 'Incapacitated', text: "Can't take actions or reactions." },
  { name: 'Invisible', text: "Can't be seen without help. Its attacks have advantage; attacks against it have disadvantage." },
  { name: 'Paralyzed', text: 'Incapacitated, cannot move or speak. Hits from within 5 ft. are critical.' },
  { name: 'Poisoned', text: 'Disadvantage on attack rolls and ability checks.' },
  { name: 'Prone', text: 'Can only crawl. Melee attacks against it have advantage, ranged have disadvantage.' },
  { name: 'Restrained', text: 'Speed 0. Disadvantage on attacks and DEX saves; attacks against it have advantage.' },
  { name: 'Stunned', text: 'Incapacitated, cannot move, and automatically fails STR and DEX saves.' },
  { name: 'Unconscious', text: 'Drops what it holds and falls prone. Hits from within 5 ft. are critical.' },
]

export function Conditions() {
  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconAlertTriangle size={18} /> Conditions
        </Group>
      </Title>
      <Text size="xs" c="dimmed" mb="xs">
        Hover a condition for a quick reminder.
      </Text>
      <Group gap={6}>
        {CONDITIONS.map((c) => (
          <HoverCard key={c.name} width={260} shadow="lg" withArrow openDelay={100}>
            <HoverCard.Target>
              <Badge variant="outline" color="gold" style={{ cursor: 'help' }}>
                {c.name}
              </Badge>
            </HoverCard.Target>
            <HoverCard.Dropdown>
              <Text ff="heading" fw={700} c="gold.4" mb={4}>
                {c.name}
              </Text>
              <Text size="sm">{c.text}</Text>
            </HoverCard.Dropdown>
          </HoverCard>
        ))}
      </Group>
    </Card>
  )
}
