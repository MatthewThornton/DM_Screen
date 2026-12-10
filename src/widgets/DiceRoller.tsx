import { Button, Card, Group, NumberInput, SegmentedControl, Stack, Text, Title } from '@mantine/core'
import { IconDice5 } from '@tabler/icons-react'
import { useState } from 'react'

const DICE = ['4', '6', '8', '10', '12', '20', '100']

interface Roll {
  label: string
  rolls: number[]
  total: number
}

export function DiceRoller() {
  const [die, setDie] = useState('20')
  const [count, setCount] = useState<number | string>(1)
  const [modifier, setModifier] = useState<number | string>(0)
  const [history, setHistory] = useState<Roll[]>([])

  const roll = () => {
    const sides = Number(die)
    const n = Math.max(1, Number(count) || 1)
    const mod = Number(modifier) || 0
    const rolls = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides))
    const total = rolls.reduce((a, b) => a + b, 0) + mod
    const modText = mod === 0 ? '' : mod > 0 ? `+${mod}` : `${mod}`
    setHistory((h) => [{ label: `${n}d${sides}${modText}`, rolls, total }, ...h].slice(0, 5))
  }

  const latest = history[0]

  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconDice5 size={18} /> Dice
        </Group>
      </Title>
      <Stack gap="sm">
        <SegmentedControl
          fullWidth
          size="xs"
          value={die}
          onChange={setDie}
          data={DICE.map((d) => ({ label: `d${d}`, value: d }))}
        />
        <Group grow>
          <NumberInput label="Count" min={1} max={20} value={count} onChange={setCount} size="xs" />
          <NumberInput label="Modifier" value={modifier} onChange={setModifier} size="xs" />
        </Group>
        <Button onClick={roll} fullWidth>
          Roll
        </Button>
        <Stack gap={0} align="center" py="xs">
          <Text ff="heading" fz={48} fw={700} c="gold.4" lh={1}>
            {latest ? latest.total : '—'}
          </Text>
          <Text size="xs" c="dimmed">
            {latest ? `${latest.label}  [${latest.rolls.join(', ')}]` : 'No rolls yet'}
          </Text>
        </Stack>
        {history.slice(1).map((r, i) => (
          <Group key={i} justify="space-between">
            <Text size="xs" c="dimmed">
              {r.label}
            </Text>
            <Text size="xs" fw={600}>
              {r.total}
            </Text>
          </Group>
        ))}
      </Stack>
    </Card>
  )
}
