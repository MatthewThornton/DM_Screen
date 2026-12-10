import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Indicator,
  NumberInput,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Title,
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { useLocalStorage } from '@mantine/hooks'
import { IconDice5, IconTrash, IconX } from '@tabler/icons-react'
import { useState } from 'react'
import {
  addDie,
  DICE,
  formatExpression,
  poolNotations,
  poolSize,
  removeDie,
  rollPool,
  totalOf,
  type Die,
  type Pool,
  type RolledGroup,
} from '../dice/dicePool'
import { roll3d } from '../dice/diceBox'

interface Roll {
  expression: string
  groups: RolledGroup[]
  total: number
}

function DieButton({ die, count, onAdd, onRemove }: { die: Die; count: number; onAdd: () => void; onRemove: () => void }) {
  return (
    <Indicator label={count} size={18} color="gold" disabled={!count} offset={4} styles={{ indicator: { color: 'var(--mantine-color-dark-9)', fontWeight: 700 } }}>
      <UnstyledButton
        onClick={onAdd}
        onContextMenu={(e) => {
          e.preventDefault()
          onRemove()
        }}
        aria-label={`Add a d${die}${count ? ` (${count} in pool)` : ''}`}
        w="100%"
        py={8}
        style={{
          borderRadius: 'var(--mantine-radius-sm)',
          border: `1px solid ${count ? 'var(--mantine-color-crimson-6)' : 'var(--mantine-color-dark-4)'}`,
          background: count ? 'rgba(156, 12, 26, 0.25)' : 'var(--mantine-color-dark-6)',
          textAlign: 'center',
        }}
      >
        <Text ff="heading" fw={700} size="sm">
          d{die}
        </Text>
      </UnstyledButton>
    </Indicator>
  )
}

export function DiceRoller() {
  const [pool, setPool] = useState<Pool>({})
  const [modifier, setModifier] = useState<number | string>(0)
  const [history, setHistory] = useState<Roll[]>([])
  const [rolling, setRolling] = useState(false)
  const [use3d, setUse3d] = useLocalStorage({ key: 'dm-screen:dice-3d', defaultValue: true })

  const mod = Number(modifier) || 0
  const expression = formatExpression(pool, mod)

  const roll = async () => {
    if (!poolSize(pool) || rolling) return
    setRolling(true)
    let groups: RolledGroup[]
    try {
      groups = use3d ? await roll3d(poolNotations(pool)) : rollPool(pool)
    } catch (err) {
      console.warn('3D dice unavailable, rolling without them.', err)
      groups = rollPool(pool)
    }
    setHistory((h) => [{ expression, groups, total: totalOf(groups, mod) }, ...h].slice(0, 6))
    setRolling(false)
  }

  const latest = history[0]

  return (
    <Card h="100%">
      <Group justify="space-between" mb="sm">
        <Title order={4} className="section-title">
          <Group gap={6}>
            <IconDice5 size={18} /> Dice
          </Group>
        </Title>
        <Switch size="xs" label="3D dice" checked={use3d} onChange={(e) => setUse3d(e.currentTarget.checked)} />
      </Group>

      <Stack gap="sm">
        <SimpleGrid cols={7} spacing={6}>
          {DICE.map((d) => (
            <DieButton
              key={d}
              die={d}
              count={pool[d] ?? 0}
              onAdd={() => setPool((p) => addDie(p, d))}
              onRemove={() => setPool((p) => removeDie(p, d))}
            />
          ))}
        </SimpleGrid>
        <Text size="xs" c="dimmed">
          Click a die to add it, right-click to remove one.
        </Text>

        <Group gap="xs" wrap="nowrap" align="flex-end">
          <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
            <Text size="xs" fw={500}>
              Pool
            </Text>
            <Group gap={4} mih={30} p={4} style={{ border: '1px solid var(--mantine-color-dark-4)', borderRadius: 'var(--mantine-radius-sm)' }}>
              {poolNotations(pool).length === 0 && (
                <Text size="xs" c="dimmed" px={4}>
                  Empty
                </Text>
              )}
              {DICE.filter((d) => pool[d]).map((d) => (
                <Badge
                  key={d}
                  variant="light"
                  color="crimson"
                  tt="none"
                  rightSection={
                    <ActionIcon size={14} variant="transparent" color="crimson.2" aria-label={`Remove a d${d}`} onClick={() => setPool((p) => removeDie(p, d))}>
                      <IconX size={10} />
                    </ActionIcon>
                  }
                >
                  {pool[d]}d{d}
                </Badge>
              ))}
            </Group>
          </Stack>
          <NumberInput label="Modifier" value={modifier} onChange={setModifier} w={90} size="xs" />
          <Tooltip label="Clear the pool">
            <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Clear the pool" onClick={() => setPool({})} disabled={!poolSize(pool)}>
              <IconTrash size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>

        <Button onClick={roll} fullWidth disabled={!poolSize(pool)} loading={rolling}>
          {expression ? `Roll ${expression}` : 'Add dice to roll'}
        </Button>

        <Stack gap={0} align="center" py="xs">
          <Text ff="heading" fz={48} fw={700} c="gold.4" lh={1}>
            {latest ? latest.total : '—'}
          </Text>
          <Text size="xs" c="dimmed" ta="center">
            {latest
              ? `${latest.expression}: ${latest.groups.map((g) => `d${g.sides} [${g.rolls.join(', ')}]`).join(' ')}`
              : 'No rolls yet'}
          </Text>
        </Stack>
        {history.slice(1).map((r, i) => (
          <Group key={i} justify="space-between">
            <Text size="xs" c="dimmed">
              {r.expression}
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
