import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  NumberInput,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core'
import { useLocalStorage } from '@mantine/hooks'
import { IconPlus, IconSkull, IconTrash } from '@tabler/icons-react'
import { Fragment, useState } from 'react'
import { loadMonsters } from '../data/srd'
import { useSrd } from '../data/srd/useSrd'
import {
  averageDamage,
  criticalDamage,
  parseDamage,
  resolveTarget,
  statBlockAttacks,
  type AttackResult,
  type MobTarget,
  type RollMode,
  type TargetResult,
} from '../mob/mobMath'
import { useSelectedMonster } from '../state/selectedMonster'
import { signed } from './statBlockFormat'

interface MobSettings {
  name: string
  attackBonus: number
  damage: string
}

const DEFAULT_MOB: MobSettings = { name: 'Skeletons', attackBonus: 5, damage: '1d6 + 3' }

// Demo party (matches the Party widget). Edits are saved in this browser.
const DEFAULT_TARGETS: MobTarget[] = [
  { id: 'thalia', name: 'Thalia', baseAc: 16, acMod: 0, attacks: 2, mode: 'normal', displacement: false },
  { id: 'grimm', name: 'Grimm', baseAc: 18, acMod: 0, attacks: 3, mode: 'normal', displacement: false },
  { id: 'ves', name: 'Ves', baseAc: 14, acMod: 0, attacks: 2, mode: 'normal', displacement: true },
  { id: 'orrin', name: 'Orrin', baseAc: 17, acMod: 0, attacks: 1, mode: 'normal', displacement: false },
]

const MODE_LABEL: Record<RollMode, string> = { normal: 'Normal', advantage: 'Adv', disadvantage: 'Dis' }

function attackTooltip(a: AttackResult, bonus: number, ac: number) {
  const dice =
    a.mode === 'normal'
      ? `${a.natural}`
      : `${a.natural} (rolled ${a.rolls.join(' & ')}, ${a.mode === 'advantage' ? 'Advantage' : 'Disadvantage'}${a.displaced ? ' from the cloak' : ''})`
  const verdict =
    a.outcome === 'crit'
      ? `natural 20: Critical Hit, ${a.damage} damage`
      : a.outcome === 'fumble'
        ? 'natural 1: automatic miss'
        : a.outcome === 'hit'
          ? `hits AC ${ac}, ${a.damage} damage`
          : `misses AC ${ac}`
  return `Attack ${a.index}: d20 ${dice} ${signed(bonus)} = ${a.total}. ${verdict}.`
}

function AttackChip({ a, bonus, ac }: { a: AttackResult; bonus: number; ac: number }) {
  const style =
    a.outcome === 'crit'
      ? { color: 'gold', variant: 'filled' as const, c: 'dark.9' }
      : a.outcome === 'hit'
        ? { color: 'crimson', variant: 'filled' as const }
        : { color: 'gray', variant: 'outline' as const, c: 'dimmed' }
  const label = a.outcome === 'crit' ? 'NAT 20' : a.outcome === 'fumble' ? 'NAT 1' : String(a.total)
  return (
    <Tooltip label={attackTooltip(a, bonus, ac)} multiline w={260} withArrow>
      <Badge
        {...style}
        size="md"
        tt="none"
        style={{ cursor: 'help', textDecoration: a.outcome === 'fumble' ? 'line-through' : undefined }}
        leftSection={
          a.mode !== 'normal' ? (
            <Text span size="xs" fw={700}>
              {a.mode === 'advantage' ? 'A' : 'D'}
            </Text>
          ) : undefined
        }
      >
        {label}
      </Badge>
    </Tooltip>
  )
}

function ResultRow({ result, bonus }: { result: TargetResult; bonus: number }) {
  return (
    <Group gap={6} wrap="wrap" align="center">
      {result.attacks.length === 0 && (
        <Text size="xs" c="dimmed">
          Not attacked.
        </Text>
      )}
      {result.attacks.map((a) => (
        <AttackChip key={a.index} a={a} bonus={bonus} ac={result.ac} />
      ))}
      {result.attacks.length > 0 && (
        <Text size="sm" ml="xs">
          <b>{result.hits}</b> {result.hits === 1 ? 'hit' : 'hits'}
          {result.crits > 0 && ` (${result.crits} crit${result.crits > 1 ? 's' : ''})`} ·{' '}
          <Text span fw={700} c="gold.4">
            {result.damage} damage
          </Text>
          {result.cloakDroppedAt && (
            <Text span size="xs" c="dimmed">
              {' '}
              · cloak down after attack {result.cloakDroppedAt}, until their next turn
            </Text>
          )}
        </Text>
      )}
    </Group>
  )
}

function FromStatBlock({ onPick }: { onPick: (mob: MobSettings) => void }) {
  const { monsterId } = useSelectedMonster()
  const { data: monsters } = useSrd(loadMonsters)
  const m = monsters?.find((x) => x.id === monsterId)
  const attacks = m ? statBlockAttacks(m) : []
  if (!m || attacks.length === 0) return null
  return (
    <Select
      label={`Fill from ${m.name}`}
      size="xs"
      placeholder="Pick an attack"
      value={null}
      data={attacks.map((a, i) => ({ value: String(i), label: `${a.name} ${signed(a.attackBonus)} (${a.damage})` }))}
      onChange={(v) => {
        const a = v !== null ? attacks.at(Number(v)) : undefined
        if (a) onPick({ name: m.name, attackBonus: a.attackBonus, damage: a.damage })
      }}
      w={220}
    />
  )
}

export function MobAttacks() {
  const [mob, setMob] = useLocalStorage<MobSettings>({ key: 'dm-screen:mob', defaultValue: DEFAULT_MOB })
  const [targets, setTargets] = useLocalStorage<MobTarget[]>({ key: 'dm-screen:mob-targets', defaultValue: DEFAULT_TARGETS })
  const [results, setResults] = useState<Record<string, TargetResult> | null>(null)

  const damage = parseDamage(mob.damage)
  const update = (id: string, patch: Partial<MobTarget>) =>
    setTargets((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const totalAttacks = targets.reduce((n, t) => n + Math.max(0, t.attacks), 0)
  const totalDamage = results ? Object.values(results).reduce((n, r) => n + r.damage, 0) : 0

  const roll = () => {
    if (!damage) return
    const attacker = { attackBonus: mob.attackBonus, damage }
    setResults(Object.fromEntries(targets.map((t) => [t.id, resolveTarget(t, attacker)])))
  }

  return (
    <Card>
      <Group justify="space-between" mb="sm">
        <Title order={4} className="section-title">
          <Group gap={6}>
            <IconSkull size={18} /> Mob Attacks
          </Group>
        </Title>
        {results && (
          <Text size="sm">
            Party takes{' '}
            <Text span ff="heading" fw={700} fz="lg" c="gold.4">
              {totalDamage}
            </Text>{' '}
            damage
          </Text>
        )}
      </Group>

      <Group gap="xs" align="flex-end" mb="sm" wrap="wrap">
        <TextInput label="Mob" size="xs" value={mob.name} onChange={(e) => setMob({ ...mob, name: e.currentTarget.value })} w={160} />
        <NumberInput
          label="Attack bonus"
          size="xs"
          value={mob.attackBonus}
          onChange={(v) => setMob({ ...mob, attackBonus: Number(v) || 0 })}
          w={100}
        />
        <TextInput
          label="Damage per hit"
          size="xs"
          value={mob.damage}
          onChange={(e) => setMob({ ...mob, damage: e.currentTarget.value })}
          error={damage ? undefined : 'Use dice like 1d6 + 3'}
          w={130}
        />
        {damage && (
          <Text size="xs" c="dimmed" pb={6}>
            avg {averageDamage(damage)} · crit {criticalDamage(damage)}
            {damage.dice.length === 0 && ' (no dice to double)'}
          </Text>
        )}
        <FromStatBlock onPick={(m) => setMob(m)} />
      </Group>

      <Table.ScrollContainer minWidth={640}>
        <Table verticalSpacing={4} withRowBorders={false}>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Target</Table.Th>
              <Table.Th w={80}>Base AC</Table.Th>
              <Table.Th w={80}>
                <Tooltip label="Temporary AC: Shield +5, half cover +2, three-quarters cover +5">
                  <span style={{ cursor: 'help' }}>AC mod</span>
                </Tooltip>
              </Table.Th>
              <Table.Th w={90}>
                <Tooltip label="Attacks against this target this round. A monster with Multiattack counts once per attack.">
                  <span style={{ cursor: 'help' }}>Attacks</span>
                </Tooltip>
              </Table.Th>
              <Table.Th w={180}>Attackers roll with</Table.Th>
              <Table.Th w={70}>
                <Tooltip
                  multiline
                  w={260}
                  label="Cloak of Displacement: attackers have Disadvantage until the wearer takes damage, then it stops until the start of their next turn. It doesn't work while their Speed is 0 (e.g. Grappled)."
                >
                  <span style={{ cursor: 'help' }}>Cloak</span>
                </Tooltip>
              </Table.Th>
              <Table.Th w={36} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {targets.map((t) => (
              <Fragment key={t.id}>
                <Table.Tr style={{ borderTop: '1px solid var(--mantine-color-dark-5)' }}>
                  <Table.Td>
                    <TextInput size="xs" value={t.name} onChange={(e) => update(t.id, { name: e.currentTarget.value })} aria-label="Target name" />
                  </Table.Td>
                  <Table.Td>
                    <NumberInput size="xs" min={0} value={t.baseAc} onChange={(v) => update(t.id, { baseAc: Number(v) || 0 })} aria-label={`${t.name} base AC`} />
                  </Table.Td>
                  <Table.Td>
                    <NumberInput size="xs" value={t.acMod} onChange={(v) => update(t.id, { acMod: Number(v) || 0 })} aria-label={`${t.name} AC modifier`} />
                  </Table.Td>
                  <Table.Td>
                    <NumberInput size="xs" min={0} max={200} value={t.attacks} onChange={(v) => update(t.id, { attacks: Math.max(0, Number(v) || 0) })} aria-label={`Attacks on ${t.name}`} />
                  </Table.Td>
                  <Table.Td>
                    <SegmentedControl
                      size="xs"
                      fullWidth
                      value={t.mode}
                      onChange={(v) => update(t.id, { mode: v as RollMode })}
                      data={(['normal', 'advantage', 'disadvantage'] as RollMode[]).map((m) => ({ value: m, label: MODE_LABEL[m] }))}
                    />
                  </Table.Td>
                  <Table.Td>
                    <Checkbox
                      checked={t.displacement}
                      onChange={(e) => update(t.id, { displacement: e.currentTarget.checked })}
                      aria-label={`${t.name} has Cloak of Displacement`}
                    />
                  </Table.Td>
                  <Table.Td>
                    <ActionIcon variant="subtle" color="gray" aria-label={`Remove ${t.name}`} onClick={() => setTargets((ts) => ts.filter((x) => x.id !== t.id))}>
                      <IconTrash size={14} />
                    </ActionIcon>
                  </Table.Td>
                </Table.Tr>
                {results?.[t.id] && (
                  <Table.Tr>
                    <Table.Td colSpan={7} pb="sm">
                      <ResultRow result={results[t.id]} bonus={mob.attackBonus} />
                    </Table.Td>
                  </Table.Tr>
                )}
              </Fragment>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <Group justify="space-between" mt="sm">
        <Button
          variant="subtle"
          size="xs"
          leftSection={<IconPlus size={14} />}
          onClick={() =>
            setTargets((ts) => [
              ...ts,
              { id: crypto.randomUUID(), name: `Target ${ts.length + 1}`, baseAc: 15, acMod: 0, attacks: 1, mode: 'normal', displacement: false },
            ])
          }
        >
          Add target
        </Button>
        <Stack gap={0} align="flex-end">
          <Button leftSection={<IconSkull size={16} />} onClick={roll} disabled={!damage || totalAttacks === 0}>
            Attack! ({totalAttacks} {totalAttacks === 1 ? 'attack' : 'attacks'})
          </Button>
          <Text size="xs" c="dimmed" mt={4}>
            Natural 20 always hits and crits · natural 1 always misses · A/D = rolled with Advantage/Disadvantage
          </Text>
        </Stack>
      </Group>
    </Card>
  )
}
