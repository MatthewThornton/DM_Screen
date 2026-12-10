import { Badge, Card, Divider, Group, List, NumberInput, Paper, Skeleton, Stack, Text, Title, Tooltip } from '@mantine/core'
import { IconSparkles } from '@tabler/icons-react'
import { useState } from 'react'
import { RichText } from '../components/RichText'
import { loadSpells } from '../data/srd'
import { useSrd } from '../data/srd/useSrd'
import { PB_BY_LEVEL, spellcasting } from './spellMath'
import { signed } from './statBlockFormat'

function Formula({ result, parts }: { result: string; parts: string[] }) {
  return (
    <Group gap={6} wrap="wrap">
      <Text ff="heading" fw={700} c="gold.4" w={72}>
        {result}
      </Text>
      <Text c="dimmed">=</Text>
      {parts.map((p, i) => (
        <Group key={p} gap={6} wrap="nowrap">
          {i > 0 && <Text c="dimmed">+</Text>}
          <Badge variant="light" color={p === '8' ? 'gray' : 'crimson'} size="md" tt="none">
            {p}
          </Badge>
        </Group>
      ))}
    </Group>
  )
}

function SaveDcCalculator() {
  const [score, setScore] = useState<number | string>(16)
  const [level, setLevel] = useState<number | string>(5)
  const { mod, pb, saveDc, attack } = spellcasting(Number(score) || 10, Number(level) || 1)

  return (
    <Paper p="sm" bg="dark.7">
      <Group grow align="flex-end" gap="xs">
        <NumberInput label="Ability score" size="xs" min={1} max={30} value={score} onChange={setScore} />
        <NumberInput label="Level" size="xs" min={1} max={20} value={level} onChange={setLevel} />
      </Group>
      <Group justify="space-around" mt="sm">
        <Stack gap={0} align="center">
          <Text size="xs" c="dimmed">
            Save DC
          </Text>
          <Text ff="heading" fz={32} fw={700} c="gold.4" lh={1.1}>
            {saveDc}
          </Text>
        </Stack>
        <Stack gap={0} align="center">
          <Text size="xs" c="dimmed">
            Spell attack
          </Text>
          <Text ff="heading" fz={32} fw={700} c="gold.4" lh={1.1}>
            {signed(attack)}
          </Text>
        </Stack>
      </Group>
      <Text size="xs" c="dimmed" ta="center">
        modifier {signed(mod)} · proficiency bonus {signed(pb)}
      </Text>
    </Paper>
  )
}

function CounterspellCard() {
  const { data: spells } = useSrd(loadSpells)
  const cs = spells?.find((s) => s.id === 'counterspell')
  if (!cs) return <Skeleton h={120} />

  return (
    <Stack gap={6}>
      <Group gap={6}>
        <Badge size="sm" variant="outline" color="gold">
          Level {cs.level} {cs.school}
        </Badge>
        <Badge size="sm" variant="outline" color="gray">
          Reaction
        </Badge>
        <Badge size="sm" variant="outline" color="gray">
          {cs.range}
        </Badge>
        <Badge size="sm" variant="outline" color="gray">
          {cs.components.join(', ')}
        </Badge>
      </Group>
      <Text size="xs" c="dimmed">
        <b>Trigger:</b> {cs.castingTime.replace(/^Reaction, which you take /, 'you take it ')}
      </Text>
      <Paper p="xs" bg="dark.7" style={{ borderLeft: '3px solid var(--mantine-color-crimson-7)' }}>
        <RichText text={cs.description} mb={0} />
      </Paper>
      <Text size="sm" fw={700} c="crimson.3" mt={4}>
        At the table
      </Text>
      <List size="sm" spacing={2}>
        <List.Item>
          The <b>caster</b> rolls a Constitution save against the counterspeller&apos;s spell save DC.
        </List.Item>
        <List.Item>
          The spell&apos;s level doesn&apos;t matter, and casting Counterspell with a higher slot gives no bonus.
        </List.Item>
        <List.Item>
          On a failure the spell and its action are lost, but a <b>spell slot is not used up</b>.
        </List.Item>
        <List.Item>
          It&apos;s a save, so <b>Legendary Resistance</b> can turn a failure into a success, and <b>Magic Resistance</b>{' '}
          gives Advantage.
        </List.Item>
      </List>
      <Tooltip
        multiline
        w={300}
        withArrow
        label="2014 Counterspell stopped spells of level 3 or lower automatically; higher-level spells needed an ability check, and upcasting raised the automatic level. In 2024 every spell is resisted with a Constitution save instead."
      >
        <Text size="xs" c="dimmed" td="underline" style={{ textDecorationStyle: 'dotted', cursor: 'help', width: 'fit-content' }}>
          What changed from 2014?
        </Text>
      </Tooltip>
    </Stack>
  )
}

export function MagicRules() {
  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconSparkles size={18} /> Magic Rules
        </Group>
      </Title>

      <Text size="sm" fw={700} c="crimson.3" mb={4}>
        Spell save DC
      </Text>
      <Stack gap={6} mb="xs">
        <Formula result="Save DC" parts={['8', 'ability mod', 'prof. bonus']} />
        <Formula result="Attack" parts={['ability mod', 'prof. bonus']} />
        <Text size="xs" c="dimmed">
          &ldquo;Ability mod&rdquo; is the caster&apos;s spellcasting ability modifier (INT, WIS or CHA by class).
        </Text>
        <Text size="xs" c="dimmed">
          Proficiency bonus by level:{' '}
          {PB_BY_LEVEL.map((r) => `${r.levels} ${signed(r.pb)}`).join(' · ')}
        </Text>
      </Stack>
      <SaveDcCalculator />

      <Divider my="md" color="crimson.8" />
      <Text size="sm" fw={700} c="crimson.3" mb={4}>
        Counterspell (2024)
      </Text>
      <CounterspellCard />
    </Card>
  )
}
