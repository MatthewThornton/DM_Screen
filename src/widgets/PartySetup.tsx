import {
  ActionIcon,
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  FileButton,
  Group,
  Menu,
  Modal,
  NumberInput,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core'
import { IconDots, IconDownload, IconExternalLink, IconPlus, IconTrash, IconUpload, IconUsersGroup } from '@tabler/icons-react'
import { useState, type MouseEvent } from 'react'
import { describeMember, exportParty, importParty, isDemoMember, newMember, safeUrl, type PartyMember } from '../party/party'
import { useParty } from '../party/PartyProvider'
import { signed } from './statBlockFormat'

export const AVATAR_COLORS = ['green', 'crimson', 'grape', 'gold', 'blue', 'teal', 'orange', 'pink']

type NumberField = {
  [K in keyof PartyMember]: PartyMember[K] extends number ? K : never
}[keyof PartyMember]

function MemberForm({
  initial,
  isNew,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: PartyMember
  isNew: boolean
  onSave: (m: PartyMember) => void
  onDelete: () => void
  onCancel: () => void
}) {
  const [m, setM] = useState(initial)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const set = (patch: Partial<PartyMember>) => setM((cur) => ({ ...cur, ...patch }))
  const num = (field: NumberField, label: string, props: { min?: number; max?: number; description?: string } = {}) => (
    <NumberInput
      label={label}
      size="xs"
      value={m[field]}
      onChange={(v) => set({ [field]: typeof v === 'number' ? v : Number(v) || 0 })}
      allowDecimal={false}
      {...props}
    />
  )
  const nameMissing = m.name.trim() === ''
  const urlBad = m.sheetUrl.trim() !== '' && safeUrl(m.sheetUrl) === ''

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!nameMissing && !urlBad) onSave(m)
      }}
    >
      <Stack gap="sm">
        <SimpleGrid cols={2} spacing="xs">
          <TextInput label="Character name" size="xs" required value={m.name} onChange={(e) => set({ name: e.currentTarget.value })} data-autofocus />
          <TextInput label="Player" size="xs" value={m.player} onChange={(e) => set({ player: e.currentTarget.value })} />
        </SimpleGrid>
        <SimpleGrid cols={2} spacing="xs">
          <TextInput label="Class" size="xs" placeholder="e.g. Paladin" value={m.className} onChange={(e) => set({ className: e.currentTarget.value })} />
          <TextInput label="Subclass" size="xs" placeholder="e.g. Oath of Devotion" value={m.subclass} onChange={(e) => set({ subclass: e.currentTarget.value })} />
        </SimpleGrid>
        <SimpleGrid cols={2} spacing="xs">
          <TextInput label="Species" size="xs" placeholder="e.g. Aasimar" value={m.species} onChange={(e) => set({ species: e.currentTarget.value })} />
          {num('level', 'Level', { min: 1, max: 20 })}
        </SimpleGrid>
        <SimpleGrid cols={4} spacing="xs">
          {num('ac', 'AC', { min: 0, max: 50 })}
          {num('hpMax', 'Max HP', { min: 1 })}
          {num('hpCurrent', 'Current HP', { min: 0 })}
          {num('hpTemp', 'Temp HP', { min: 0 })}
        </SimpleGrid>
        <SimpleGrid cols={3} spacing="xs">
          {num('speed', 'Speed (ft.)', { min: 0 })}
          {num('initiativeBonus', 'Initiative bonus')}
          <NumberInput
            label="Spell save DC"
            size="xs"
            placeholder="none"
            value={m.spellSaveDc ?? ''}
            onChange={(v) => set({ spellSaveDc: v === '' ? null : Number(v) })}
            min={1}
            max={40}
            allowDecimal={false}
          />
        </SimpleGrid>
        <SimpleGrid cols={3} spacing="xs">
          {num('passivePerception', 'Passive Perception', { min: 0 })}
          {num('passiveInsight', 'Passive Insight', { min: 0 })}
          {num('passiveInvestigation', 'Passive Investigation', { min: 0 })}
        </SimpleGrid>
        <TextInput
          label="D&D Beyond sheet link"
          size="xs"
          placeholder="https://www.dndbeyond.com/characters/…"
          value={m.sheetUrl}
          onChange={(e) => set({ sheetUrl: e.currentTarget.value })}
          error={urlBad ? 'Paste a full link starting with https://' : undefined}
        />
        <Checkbox
          size="xs"
          label="Wears a Cloak of Displacement (attackers have Disadvantage until it takes damage)"
          checked={m.cloakOfDisplacement}
          onChange={(e) => set({ cloakOfDisplacement: e.currentTarget.checked })}
        />
        <Checkbox
          size="xs"
          label="Can cast Shield (Reaction when hit: +5 AC until their next turn)"
          checked={m.canCastShield}
          onChange={(e) => set({ canCastShield: e.currentTarget.checked })}
        />
        <Textarea label="Notes" size="xs" autosize minRows={2} value={m.notes} onChange={(e) => set({ notes: e.currentTarget.value })} />

        <Group justify="space-between" mt="xs">
          {isNew ? (
            <span />
          ) : confirmDelete ? (
            <Group gap="xs">
              <Text size="xs">Remove {m.name || 'this character'} from the party?</Text>
              <Button size="xs" color="crimson" onClick={onDelete}>
                Remove
              </Button>
              <Button size="xs" variant="default" onClick={() => setConfirmDelete(false)}>
                Keep
              </Button>
            </Group>
          ) : (
            <Button size="xs" variant="subtle" color="gray" onClick={() => setConfirmDelete(true)}>
              Remove from party
            </Button>
          )}
          <Group gap="xs">
            <Button size="xs" variant="default" onClick={onCancel}>
              Cancel
            </Button>
            <Button size="xs" type="submit" disabled={nameMissing || urlBad}>
              {isNew ? 'Add to party' : 'Save'}
            </Button>
          </Group>
        </Group>
      </Stack>
    </form>
  )
}

/** Paste or pick an exported party file; replace the party or add to it. */
function ImportDialog({ onDone }: { onDone: () => void }) {
  const { party, replaceParty } = useParty()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const parsed = () => {
    try {
      const members = importParty(text)
      setError(null)
      return members
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return null
    }
  }

  return (
    <Stack gap="sm">
      <Text size="sm">Paste a party export below, or choose the file you exported.</Text>
      <FileButton
        accept="application/json,.json"
        onChange={async (file) => {
          if (file) setText(await file.text())
        }}
      >
        {(props) => (
          <Button {...props} size="xs" variant="default" leftSection={<IconUpload size={14} />} w="fit-content">
            Choose file…
          </Button>
        )}
      </FileButton>
      <Textarea
        size="xs"
        autosize
        minRows={6}
        maxRows={14}
        placeholder='{ "app": "dm-screen", "kind": "party", "party": [ … ] }'
        value={text}
        onChange={(e) => setText(e.currentTarget.value)}
        error={error}
        styles={{ input: { fontFamily: 'monospace' } }}
        aria-label="Party JSON"
      />
      <Group justify="flex-end" gap="xs">
        <Button size="xs" variant="default" onClick={onDone}>
          Cancel
        </Button>
        <Button
          size="xs"
          variant="light"
          disabled={!text.trim()}
          onClick={() => {
            const members = parsed()
            if (members) {
              replaceParty([...party, ...members])
              onDone()
            }
          }}
        >
          Add to party
        </Button>
        <Button
          size="xs"
          disabled={!text.trim()}
          onClick={() => {
            const members = parsed()
            if (members) {
              replaceParty(members)
              onDone()
            }
          }}
        >
          Replace party
        </Button>
      </Group>
    </Stack>
  )
}

function downloadParty(party: PartyMember[]) {
  const blob = new Blob([exportParty(party)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `dm-screen-party-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function PartySetup() {
  const { party, addMember, updateMember, removeMember, replaceParty } = useParty()
  const [dialog, setDialog] = useState<'import' | 'clear' | null>(null)
  const demoCount = party.filter(isDemoMember).length
  // `editing` stays set while the dialog animates closed, so its title and form don't blank out.
  const [editing, setEditing] = useState<{ member: PartyMember; isNew: boolean } | null>(null)
  const [opened, setOpened] = useState(false)
  const [openCount, setOpenCount] = useState(0) // a fresh form each time, so cancelled edits don't linger
  const open = (e: { member: PartyMember; isNew: boolean }) => {
    setEditing(e)
    setOpenCount((n) => n + 1)
    setOpened(true)
  }
  const close = () => setOpened(false)

  return (
    <Card>
      <Group justify="space-between" mb="sm">
        <Title order={4} className="section-title">
          <Group gap={6}>
            <IconUsersGroup size={18} /> Party Setup
          </Group>
        </Title>
        <Group gap="xs">
          <Button size="xs" leftSection={<IconPlus size={14} />} onClick={() => open({ member: newMember(crypto.randomUUID()), isNew: true })}>
            Add character
          </Button>
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon variant="default" size="md" aria-label="More party options">
                <IconDots size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconUpload size={14} />} onClick={() => setDialog('import')}>
                Import party…
              </Menu.Item>
              <Menu.Item leftSection={<IconDownload size={14} />} disabled={party.length === 0} onClick={() => downloadParty(party)}>
                Export party
              </Menu.Item>
              <Menu.Divider />
              {demoCount > 0 && (
                <Menu.Item leftSection={<IconTrash size={14} />} onClick={() => replaceParty(party.filter((m) => !isDemoMember(m)))}>
                  Remove demo characters
                </Menu.Item>
              )}
              <Menu.Item color="crimson" leftSection={<IconTrash size={14} />} disabled={party.length === 0} onClick={() => setDialog('clear')}>
                Remove all characters…
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>

      {demoCount > 0 && (
        <Alert color="gold" variant="light" p="xs" mb="sm">
          <Group justify="space-between" gap="xs">
            <Text size="xs">
              {demoCount === party.length ? 'This is a demo party.' : `${demoCount} demo ${demoCount === 1 ? 'character is' : 'characters are'} still here.`} Add your own characters, then
              remove the demo ones.
            </Text>
            <Button size="compact-xs" variant="light" color="gold" onClick={() => replaceParty(party.filter((m) => !isDemoMember(m)))}>
              Remove demo characters
            </Button>
          </Group>
        </Alert>
      )}

      {party.length === 0 ? (
        <Text size="sm" c="dimmed" ta="center" py="md">
          No characters yet. Add your party to use them in the other widgets.
        </Text>
      ) : (
        <Table.ScrollContainer minWidth={400}>
          <Table verticalSpacing={4} highlightOnHover layout="fixed">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Character</Table.Th>
                <Table.Th w={40}>AC</Table.Th>
                <Table.Th w={70}>HP</Table.Th>
                <Table.Th w={44}>
                  <Tooltip label="Initiative bonus">
                    <span style={{ cursor: 'help' }}>Init</span>
                  </Tooltip>
                </Table.Th>
                <Table.Th w={92}>
                  <Tooltip label="Passive Perception / Insight / Investigation">
                    <span style={{ cursor: 'help' }}>Passives</span>
                  </Tooltip>
                </Table.Th>
                <Table.Th w={40}>
                  <Tooltip label="Spell save DC">
                    <span style={{ cursor: 'help' }}>DC</span>
                  </Tooltip>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {party.map((m, i) => (
                <Table.Tr
                  key={m.id}
                  onClick={() => open({ member: m, isNew: false })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      open({ member: m, isNew: false })
                    }
                  }}
                  tabIndex={0}
                  aria-label={`Edit ${m.name}`}
                  style={{ cursor: 'pointer' }}
                >
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Avatar size="sm" radius="xl" color={AVATAR_COLORS[i % AVATAR_COLORS.length]}>
                        {m.name.charAt(0).toUpperCase()}
                      </Avatar>
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" fw={600} truncate>
                          {m.name}
                          {m.sheetUrl && (
                            <Tooltip label="Open D&D Beyond sheet">
                              <ActionIcon
                                component="a"
                                href={m.sheetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                variant="transparent"
                                color="gray"
                                size="xs"
                                ml={2}
                                onClick={(e: MouseEvent) => e.stopPropagation()}
                                aria-label={`Open ${m.name}'s sheet`}
                                style={{ verticalAlign: 'middle' }}
                              >
                                <IconExternalLink size={12} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                          {m.canCastShield && (
                            <Tooltip label="Can cast Shield">
                              <Text span c="blue.4" ml={4} style={{ cursor: 'help' }}>
                                ◆
                              </Text>
                            </Tooltip>
                          )}
                          {m.cloakOfDisplacement && (
                            <Tooltip label="Cloak of Displacement">
                              <Text span c="gold.4" ml={4} style={{ cursor: 'help' }}>
                                ✦
                              </Text>
                            </Tooltip>
                          )}
                        </Text>
                        <Text size="xs" c="dimmed" truncate>
                          {describeMember(m)}
                          {m.player && ` · ${m.player}`}
                        </Text>
                      </div>
                    </Group>
                  </Table.Td>
                  <Table.Td>{m.ac}</Table.Td>
                  <Table.Td>
                    {m.hpCurrent}/{m.hpMax}
                    {m.hpTemp > 0 && (
                      <Text span size="xs" c="blue.4">
                        {' '}
                        +{m.hpTemp}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{signed(m.initiativeBonus)}</Table.Td>
                  <Table.Td>
                    {m.passivePerception} / {m.passiveInsight} / {m.passiveInvestigation}
                  </Table.Td>
                  <Table.Td>{m.spellSaveDc ?? '—'}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
      <Text size="xs" c="dimmed" mt="xs">
        Click a character to edit. Saved in this browser (use Export to back it up or move it); the Party panel and Mob Attacks use this list.
      </Text>

      <Modal opened={dialog === 'import'} onClose={() => setDialog(null)} title="Import party" size="lg" centered>
        <ImportDialog key={String(dialog)} onDone={() => setDialog(null)} />
      </Modal>
      <Modal opened={dialog === 'clear'} onClose={() => setDialog(null)} title="Remove all characters?" centered>
        <Stack gap="sm">
          <Text size="sm">
            This removes all {party.length} characters from this browser. Export the party first if you might want it back.
          </Text>
          <Group justify="flex-end" gap="xs">
            <Button size="xs" variant="default" onClick={() => setDialog(null)}>
              Keep them
            </Button>
            <Button
              size="xs"
              color="crimson"
              onClick={() => {
                replaceParty([])
                setDialog(null)
              }}
            >
              Remove all
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={opened}
        onClose={close}
        title={editing?.isNew ? 'Add a character' : `Edit ${editing?.member.name ?? ''}`}
        size="lg"
        centered
      >
        {editing && (
          <MemberForm
            key={openCount}
            initial={editing.member}
            isNew={editing.isNew}
            onCancel={close}
            onSave={(m) => {
              if (editing.isNew) addMember(m)
              else updateMember(m)
              close()
            }}
            onDelete={() => {
              removeMember(editing.member.id)
              close()
            }}
          />
        )}
      </Modal>
    </Card>
  )
}
