import {
  Accordion,
  Badge,
  Card,
  Group,
  List,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { IconHandGrab, IconSearch, IconSwords } from '@tabler/icons-react'
import { useMemo, useState, type ReactNode } from 'react'
import { RichText } from '../components/RichText'
import { ACTION_RULE_GROUPS, type ActionRule } from '../data/actionRules'
import { loadMonsters } from '../data/srd'
import { useSrd } from '../data/srd/useSrd'
import { useSelectedMonster } from '../state/selectedMonster'
import { CR_OPTIONS, grappleAttacks, pbForCr, unarmedStrike } from './grappleMath'
import { abilityModifier } from './spellMath'
import { formatCr, signed } from './statBlockFormat'

const PB_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9].map((pb) => ({ value: String(pb), label: `+${pb}` }))
const CR_SELECT = CR_OPTIONS.map((cr) => ({ value: String(cr), label: formatCr(cr) }))

function Stat({ label, value, math }: { label: string; value: string; math: string }) {
  return (
    <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text ff="heading" fz={24} fw={700} c="gold.4" lh={1.15}>
        {value}
      </Text>
      <Text size="xs" c="dimmed">
        {math}
      </Text>
    </Stack>
  )
}

/** All three Unarmed Strike options, each with its math spelled out. */
function UnarmedStrikeBreakdown({ strScore, pb }: { strScore: number; pb: number }) {
  const u = unarmedStrike(strScore, pb)
  return (
    <Group gap="md" align="flex-start" wrap="nowrap">
      <Stat label="Attack bonus" value={signed(u.attack)} math={`STR ${signed(u.str)} + PB ${signed(u.pb)}`} />
      <Stat label="Damage (on a hit)" value={String(u.damage)} math={`1 + STR ${signed(u.str)} Bludgeoning`} />
      <Stat label="Grapple / Shove save DC" value={String(u.dc)} math={`8 + STR ${signed(u.str)} + PB ${signed(u.pb)}`} />
    </Group>
  )
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Text size="xs" fw={700} c="crimson.3" tt="uppercase" style={{ letterSpacing: '0.04em' }}>
      {children}
    </Text>
  )
}

/** Character: STR + PB. */
function CharacterDc() {
  const [str, setStr] = useState<number | string>(16)
  const [pb, setPb] = useState<string | null>('3')
  return (
    <Paper p="xs" bg="dark.7">
      <SectionLabel>Unarmed Strike</SectionLabel>
      <Group gap="xs" my={6}>
        <NumberInput label="STR score" size="xs" min={1} max={30} value={str} onChange={setStr} w={90} />
        <Select label="Prof. bonus" size="xs" data={PB_OPTIONS} value={pb} onChange={setPb} w={90} allowDeselect={false} />
      </Group>
      <UnarmedStrikeBreakdown strScore={Number(str) || 10} pb={Number(pb ?? 2)} />
    </Paper>
  )
}

/** The monster open in the stat block: its own grapple attacks first, then its Unarmed Strike. */
function OpenMonsterDc() {
  const { monsterId } = useSelectedMonster()
  const { data: monsters } = useSrd(loadMonsters)
  const m = monsters?.find((x) => x.id === monsterId)
  if (!m) {
    return (
      <Text size="xs" c="dimmed">
        Open a monster in the stat block to see its grapple numbers here.
      </Text>
    )
  }
  const attacks = grappleAttacks(m)
  return (
    <Paper p="xs" bg="dark.7">
      <SectionLabel>Open in stat block</SectionLabel>
      <Text size="sm" fw={700} mt={2}>
        {m.name}{' '}
        <Text span size="xs" c="dimmed" fw={400}>
          CR {formatCr(m.cr)} → PB {signed(m.proficiencyBonus)} · STR {m.abilities.str} ({signed(abilityModifier(m.abilities.str))})
        </Text>
      </Text>
      <Text size="xs" fw={700} mt={6}>
        Its own grapple {attacks.length > 1 ? 'attacks' : 'attack'}
      </Text>
      {attacks.length > 0 ? (
        <Stack gap={2} mt={2}>
          {attacks.map((a) => (
            <Group key={a.name} gap={6}>
              <Badge color="gold" variant="filled" c="dark.9" size="sm">
                Escape DC {a.escapeDc}
              </Badge>
              <Text size="xs">
                {a.name}
                {a.sizeLimit ? ` · targets ${a.sizeLimit}` : ''}
              </Text>
            </Group>
          ))}
          <Text size="xs" c="dimmed">
            Grappled by this attack? Use the stat block&apos;s escape DC, not the Unarmed Strike DC.
          </Text>
        </Stack>
      ) : (
        <Text size="xs" c="dimmed" mt={2}>
          None in its stat block. If it grapples or shoves, it uses an Unarmed Strike.
        </Text>
      )}
      <Text size="xs" fw={700} mt={8} mb={2}>
        Its Unarmed Strike
      </Text>
      <UnarmedStrikeBreakdown strScore={m.abilities.str} pb={m.proficiencyBonus} />
    </Paper>
  )
}

/** Any monster by CR (PB comes from the CR table). */
function CrDc() {
  const [cr, setCr] = useState<string | null>('1')
  const [str, setStr] = useState<number | string>(14)
  const pb = pbForCr(Number(cr ?? 0))
  return (
    <Paper p="xs" bg="dark.7">
      <SectionLabel>Any monster by CR</SectionLabel>
      <Group gap="xs" my={6} align="flex-end">
        <Select label="CR" size="xs" data={CR_SELECT} value={cr} onChange={setCr} w={80} allowDeselect={false} searchable />
        <NumberInput label="STR score" size="xs" min={1} max={30} value={str} onChange={setStr} w={90} />
        <Text size="xs" c="dimmed" pb={6}>
          PB {signed(pb)} (from CR)
        </Text>
      </Group>
      <UnarmedStrikeBreakdown strScore={Number(str) || 10} pb={pb} />
    </Paper>
  )
}

function DcCalculator() {
  const [mode, setMode] = useState<'character' | 'monster'>('character')
  return (
    <Stack gap={6}>
      <SegmentedControl
        size="xs"
        value={mode}
        onChange={(v) => setMode(v as 'character' | 'monster')}
        data={[
          { value: 'character', label: 'Character' },
          { value: 'monster', label: 'Monster' },
        ]}
        w={220}
      />
      {mode === 'character' ? (
        <CharacterDc />
      ) : (
        <Stack gap="xs">
          <OpenMonsterDc />
          <CrDc />
        </Stack>
      )}
    </Stack>
  )
}

/** Grapple and Shove side by side: the facts DMs look up mid-fight. Own words; full SRD text is below. */
function GrappleShove() {
  return (
    <Stack gap="xs">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
        <Paper p="xs" bg="dark.7">
          <Group gap={6} mb={4}>
            <IconHandGrab size={16} color="var(--mantine-color-gold-4)" />
            <Text fw={700} c="gold.4" ff="heading">
              Grapple
            </Text>
          </Group>
          <List size="xs" spacing={2}>
            <List.Item>Uses one attack (an Unarmed Strike)</List.Item>
            <List.Item>Target up to one size larger; you need a free hand</List.Item>
            <List.Item>Target makes a STR or DEX save (its choice)</List.Item>
            <List.Item>Fail: Grappled. Speed 0, Disadvantage on attacks against anyone but you; you can drag it</List.Item>
            <List.Item>Escape: its action, Athletics or Acrobatics check against the same DC</List.Item>
            <List.Item>Ends if you&apos;re Incapacitated or it ends up out of reach; you can let go anytime</List.Item>
          </List>
        </Paper>
        <Paper p="xs" bg="dark.7">
          <Group gap={6} mb={4}>
            <IconSwords size={16} color="var(--mantine-color-gold-4)" />
            <Text fw={700} c="gold.4" ff="heading">
              Shove
            </Text>
          </Group>
          <List size="xs" spacing={2}>
            <List.Item>Uses one attack (an Unarmed Strike)</List.Item>
            <List.Item>Target up to one size larger; no free hand needed</List.Item>
            <List.Item>Target makes a STR or DEX save (its choice)</List.Item>
            <List.Item>Fail: push it 5 ft. away, or knock it Prone</List.Item>
            <List.Item>Prone: melee attacks from within 5 ft. have Advantage; standing up costs half its Speed</List.Item>
          </List>
        </Paper>
      </SimpleGrid>
      <DcCalculator />
    </Stack>
  )
}

function RuleList({ rules }: { rules: ActionRule[] }) {
  if (!rules.length) {
    return (
      <Text size="sm" c="dimmed" ta="center" py="sm">
        No rule matches that search.
      </Text>
    )
  }
  return (
    <Accordion variant="separated" chevronPosition="right">
      {rules.map((r) => (
        <Accordion.Item key={r.id} value={r.id}>
          <Accordion.Control py={4}>
            <Text size="sm" fw={700} c="crimson.3">
              {r.name}
            </Text>
            <Text size="xs" c="dimmed" lineClamp={2}>
              {r.summary}
            </Text>
          </Accordion.Control>
          <Accordion.Panel>
            <RichText text={r.text} />
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}

export function ActionRules() {
  const [group, setGroup] = useState('actions')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const matches = useMemo(
    () =>
      ACTION_RULE_GROUPS.flatMap((g) => g.rules).filter((r) =>
        [r.name, r.summary, r.text].some((s) => s.toLowerCase().includes(q)),
      ),
    [q],
  )
  const current = ACTION_RULE_GROUPS.find((g) => g.id === group) ?? ACTION_RULE_GROUPS[0]

  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconHandGrab size={18} /> Action Rules
        </Group>
      </Title>

      <GrappleShove />

      <Group mt="md" mb="xs" gap="xs" wrap="wrap">
        <SegmentedControl
          size="xs"
          value={group}
          onChange={(v) => {
            setGroup(v)
            setQuery('')
          }}
          data={ACTION_RULE_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
          style={{ flex: '1 1 auto' }}
        />
        <TextInput
          size="xs"
          placeholder="Search rules…"
          leftSection={<IconSearch size={14} />}
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          w={160}
          aria-label="Search action rules"
        />
      </Group>
      <RuleList rules={q ? matches : current.rules} />
    </Card>
  )
}
