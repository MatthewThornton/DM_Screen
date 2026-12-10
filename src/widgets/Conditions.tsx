import { Alert, Badge, Card, Group, HoverCard, Skeleton, Text, Title } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import { RichText } from '../components/RichText'
import { loadConditions } from '../data/srd'
import { useSrd } from '../data/srd/useSrd'

export function Conditions() {
  const { data: conditions, error } = useSrd(loadConditions)

  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconAlertTriangle size={18} /> Conditions
        </Group>
      </Title>
      <Text size="xs" c="dimmed" mb="xs">
        Hover a condition for its rules.
      </Text>
      {error && (
        <Alert color="crimson" title="Couldn't load conditions">
          {error.message}
        </Alert>
      )}
      <Group gap={6}>
        {!conditions && !error && Array.from({ length: 15 }, (_, i) => <Skeleton key={i} h={20} w={80} radius="xl" />)}
        {conditions?.map((c) => (
          <HoverCard key={c.id} width={340} shadow="lg" withArrow openDelay={100}>
            <HoverCard.Target>
              <Badge variant="outline" color="gold" style={{ cursor: 'help' }}>
                {c.name}
              </Badge>
            </HoverCard.Target>
            <HoverCard.Dropdown>
              <Text ff="heading" fw={700} c="gold.4" mb={4}>
                {c.name}
              </Text>
              <RichText text={c.description} />
            </HoverCard.Dropdown>
          </HoverCard>
        ))}
      </Group>
    </Card>
  )
}
