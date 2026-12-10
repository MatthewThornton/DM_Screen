import {
  Badge,
  Button,
  Card,
  Checkbox,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core'
import { useLocalStorage } from '@mantine/hooks'
import { IconSkull } from '@tabler/icons-react'
import { Fragment, useMemo, useState } from 'react'
import { loadMonsters } from '../data/srd'
import { useSrd } from '../data/srd/useSrd'
import {
  averageDamage,
  criticalDamage,
  parseDamage,
  preRoll,
  resolveTarget,
  scriptedD20,
  SHIELD_BONUS,
  statBlockAttacks,
  type AttackResult,
  type MobAttacker,
  type ShieldDecisions,
  type MobTarget,
  type RollMode,
  type ShieldMode,
  type TargetResult,
} from '../mob/mobMath'
import { useParty } from '../party/PartyProvider'
import { useSelectedMonster } from '../state/selectedMonster'
import { signed } from './statBlockFormat'

interface MobSettings {
  name: string
  attackBonus: number
  damage: string
}

const DEFAULT_MOB: MobSettings = { name: 'Skeletons', attackBonus: 5, damage: '1d6 + 3' }

/** Per-fight settings for one party member; name, AC and cloak come from Party Setup. */
interface TargetSettings {
  attacks?: number
  acMod?: number
  mode?: RollMode
  /** Overrides the character's cloak for this fight (e.g. it's suppressed while their Speed is 0). */
  displacement?: boolean
  shield?: ShieldMode
}

const SHIELD_OPTIONS: { value: ShieldMode; label: string }[] = [
  { value: 'none', label: 'No' },
  { value: 'reaction', label: 'Ask when hit' },
  { value: 'active', label: 'Up (+5)' },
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
        : a.shieldCast
          ? `would hit AC ${ac}, but Shield raises it to ${ac + 5}: miss`
          : a.outcome === 'hit'
            ? `hits AC ${a.shielded ? `${ac + 5} (Shield)` : ac}, ${a.damage} damage`
            : `misses AC ${a.shielded ? `${ac + 5} (Shield)` : ac}`
  return `Attack ${a.index}: d20 ${dice} ${signed(bonus)} = ${a.total}. ${verdict}.`
}

function AttackChip({ a, bonus, ac, pending = false }: { a: AttackResult; bonus: number; ac: number; pending?: boolean }) {
  const style = pending
    ? { color: 'blue', variant: 'light' as const }
    : a.outcome === 'crit'
      ? { color: 'gold', variant: 'filled' as const, c: 'dark.9' }
      : a.outcome === 'hit'
        ? { color: 'crimson', variant: 'filled' as const }
        : a.shieldCast
          ? { color: 'blue', variant: 'outline' as const }
          : { color: 'gray', variant: 'outline' as const, c: 'dimmed' }
  const label = pending ? `${a.total}?` : a.outcome === 'crit' ? 'NAT 20' : a.outcome === 'fumble' ? 'NAT 1' : String(a.total)
  return (
    <Tooltip
      label={pending ? `Attack ${a.index}: ${a.total} hits AC ${ac}. Waiting: cast Shield or take the hit?` : attackTooltip(a, bonus, ac)}
      multiline
      w={260}
      withArrow
    >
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
        <AttackChip key={a.index} a={a} bonus={bonus} ac={result.ac} pending={a.index === result.pendingShieldAt} />
      ))}
      {result.attacks.length > 0 && (
        <Text size="sm" ml="xs">
          <b>{result.hits}</b> {result.hits === 1 ? 'hit' : 'hits'}
          {result.crits > 0 && ` (${result.crits} crit${result.crits > 1 ? 's' : ''})`} ·{' '}
          <Text span fw={700} c="gold.4">
            {result.damage} damage
          </Text>
          {result.shieldCastAt && (
            <Text span size="xs" c="blue.4">
              {' '}
              · Shield cast on attack {result.shieldCastAt}
            </Text>
          )}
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

/** The answer the DM needs after a volley: how much damage each character takes. */
function DamageSummary({
  targets,
  results,
  showRolls,
  onShowRolls,
  onShield,
}: {
  targets: MobTarget[]
  results: Record<string, TargetResult>
  showRolls: boolean
  onShowRolls: (v: boolean) => void
  onShield: (targetId: string, attack: number, cast: boolean) => void
}) {
  const total = Object.values(results).reduce((n, r) => n + r.damage, 0)
  const waiting = Object.values(results).filter((r) => r.pendingShieldAt).length
  return (
    <Paper p="sm" bg="dark.7" mt="sm">
      <Group justify="space-between" mb="xs">
        <Text size="sm" fw={700} c="crimson.3">
          Damage taken{' '}
          <Text span size="sm" c="dimmed" fw={400}>
            · party total{waiting ? ' so far' : ''}{' '}
            <Text span fw={700} c="gold.4">
              {total}
            </Text>
            {waiting > 0 && (
              <Text span c="blue.4">
                {' '}
                · waiting on {waiting} Shield {waiting === 1 ? 'decision' : 'decisions'}
              </Text>
            )}
          </Text>
        </Text>
        <Switch size="xs" label="Show each roll" checked={showRolls} onChange={(e) => onShowRolls(e.currentTarget.checked)} />
      </Group>
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 6 }} spacing="xs">
        {targets.map((t) => {
          const r = results[t.id]
          if (!r) return null
          const pending = r.pendingShieldAt ? r.attacks.at(-1) : undefined
          return (
            <Stack
              key={t.id}
              gap={0}
              p={6}
              style={{
                borderLeft: `3px solid var(--mantine-color-${pending ? 'blue-5' : r.damage > 0 ? 'crimson-7' : 'dark-4'})`,
              }}
            >
              <Text size="sm" fw={600} truncate>
                {t.name}
              </Text>
              <Text ff="heading" fz={28} fw={700} c={r.damage > 0 ? 'gold.4' : 'dimmed'} lh={1.1}>
                {r.damage}
                {pending && (
                  <Text span size="xs" c="dimmed" ff="text" fw={400}>
                    {' '}
                    so far
                  </Text>
                )}
              </Text>
              <Text size="xs" c="dimmed">
                {t.attacks === 0
                  ? 'not attacked'
                  : pending
                    ? `attack ${pending.index} of ${t.attacks}${r.hits ? ` · ${r.hits} hit${r.hits > 1 ? 's' : ''} so far` : ''}`
                    : `${r.hits} of ${t.attacks} hit${r.crits ? ` · ${r.crits} crit${r.crits > 1 ? 's' : ''}` : ''}`}
              </Text>
              {pending && (
                <Stack gap={4} mt={6} p={6} style={{ border: '1px solid var(--mantine-color-blue-7)', borderRadius: 'var(--mantine-radius-sm)' }}>
                  <Text size="xs">
                    Attack {pending.index} hits: <b>{pending.total}</b> vs AC {r.ac}. Shield (AC {r.ac + SHIELD_BONUS}) would make it miss.
                  </Text>
                  <Group gap={4} grow>
                    <Button size="compact-xs" color="blue" onClick={() => onShield(t.id, pending.index, true)}>
                      Cast Shield
                    </Button>
                    <Button size="compact-xs" variant="default" onClick={() => onShield(t.id, pending.index, false)}>
                      Take {pending.damage}
                    </Button>
                  </Group>
                </Stack>
              )}
              {r.shieldCastAt && (
                <Text size="xs" c="blue.4">
                  Shield cast on attack {r.shieldCastAt}: AC {r.ac + SHIELD_BONUS} until their next turn
                </Text>
              )}
              {r.cloakDroppedAt && (
                <Text size="xs" c="dimmed">
                  cloak down
                </Text>
              )}
            </Stack>
          )
        })}
      </SimpleGrid>
    </Paper>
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
  const { party } = useParty()
  const [settings, setSettings] = useLocalStorage<Record<string, TargetSettings>>({
    key: 'dm-screen:mob-target-settings',
    defaultValue: {},
  })
  // A volley's targets, attacker and dice are frozen when rolled, so Shield decisions replay the same rolls.
  const [volley, setVolley] = useState<{ targets: MobTarget[]; attacker: MobAttacker; rolls: Record<string, number[]> } | null>(null)
  const [decisions, setDecisions] = useState<Record<string, ShieldDecisions>>({})
  const results = useMemo(
    () =>
      volley
        ? Object.fromEntries(
            volley.targets.map((t) => [
              t.id,
              resolveTarget(t, volley.attacker, scriptedD20(volley.rolls[t.id] ?? []), decisions[t.id] ?? { declined: [] }),
            ]),
          )
        : null,
    [volley, decisions],
  )
  const decideShield = (targetId: string, attack: number, cast: boolean) =>
    setDecisions((all) => {
      const d = all[targetId] ?? { declined: [] }
      return { ...all, [targetId]: cast ? { ...d, castAt: attack } : { ...d, declined: [...d.declined, attack] } }
    })
  const [showRolls, setShowRolls] = useLocalStorage({ key: 'dm-screen:mob-show-rolls', defaultValue: false })

  const targets: MobTarget[] = party.map((m) => {
    const s = settings[m.id] ?? {}
    return {
      id: m.id,
      name: m.name,
      baseAc: m.ac,
      acMod: s.acMod ?? 0,
      attacks: s.attacks ?? 1,
      mode: s.mode ?? 'normal',
      displacement: s.displacement ?? m.cloakOfDisplacement,
      shield: s.shield ?? (m.canCastShield ? 'reaction' : 'none'),
    }
  })

  const damage = parseDamage(mob.damage)
  const update = (id: string, patch: TargetSettings) =>
    setSettings((all) => ({ ...all, [id]: { ...all[id], ...patch } }))
  const totalAttacks = targets.reduce((n, t) => n + Math.max(0, t.attacks), 0)

  const roll = () => {
    if (!damage) return
    const attacker = { attackBonus: mob.attackBonus, damage }
    setVolley({ targets, attacker, rolls: Object.fromEntries(targets.map((t) => [t.id, preRoll(t.attacks)])) })
    setDecisions({})
  }

  return (
    <Card>
      <Group justify="space-between" mb="sm">
        <Title order={4} className="section-title">
          <Group gap={6}>
            <IconSkull size={18} /> Mob Attacks
          </Group>
        </Title>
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
              <Table.Th w={120}>
                <Tooltip
                  multiline
                  w={280}
                  label="Shield is a Reaction taken when hit: +5 AC until the caster's next turn, including against that attack. Ask when hit: the volley pauses when a hit lands that Shield would turn into a miss, so the player can choose. Up (+5): already cast this round."
                >
                  <span style={{ cursor: 'help' }}>Shield</span>
                </Tooltip>
              </Table.Th>
              <Table.Th w={70}>
                <Tooltip
                  multiline
                  w={260}
                  label="Cloak of Displacement: attackers have Disadvantage until the wearer takes damage, then it stops until the start of their next turn. It doesn't work while their Speed is 0 (e.g. Grappled)."
                >
                  <span style={{ cursor: 'help' }}>Cloak</span>
                </Tooltip>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {targets.map((t) => (
              <Fragment key={t.id}>
                <Table.Tr style={{ borderTop: '1px solid var(--mantine-color-dark-5)' }}>
                  <Table.Td>
                    <Text size="sm" fw={600}>
                      {t.name}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{t.baseAc}</Text>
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
                    <Select
                      size="xs"
                      data={SHIELD_OPTIONS}
                      value={t.shield ?? 'none'}
                      onChange={(v) => v && update(t.id, { shield: v as ShieldMode })}
                      allowDeselect={false}
                      aria-label={`${t.name} Shield`}
                    />
                  </Table.Td>
                  <Table.Td>
                    <Checkbox
                      checked={t.displacement}
                      onChange={(e) => update(t.id, { displacement: e.currentTarget.checked })}
                      aria-label={`${t.name} has Cloak of Displacement`}
                    />
                  </Table.Td>
                </Table.Tr>
                {showRolls && results?.[t.id] && (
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

      {results && volley && (
        <DamageSummary targets={volley.targets} results={results} showRolls={showRolls} onShowRolls={setShowRolls} onShield={decideShield} />
      )}

      <Group justify="space-between" mt="sm">
        <Text size="xs" c="dimmed">
          Targets come from Party Setup below; edit names, AC, cloaks and Shield there.
        </Text>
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
