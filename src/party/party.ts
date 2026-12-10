// The party: the characters at the table. Saved in this browser (localStorage) for now.
// Pure helpers live here so they can be tested; React state lives in PartyProvider.

export interface PartyMember {
  id: string
  name: string
  player: string
  species: string
  className: string
  subclass: string
  level: number
  ac: number
  hpMax: number
  hpCurrent: number
  hpTemp: number
  speed: number
  initiativeBonus: number
  passivePerception: number
  passiveInsight: number
  passiveInvestigation: number
  /** Blank for non-casters */
  spellSaveDc: number | null
  /** Link to the character's D&D Beyond sheet */
  sheetUrl: string
  /** Wears a Cloak of Displacement (used by Mob Attacks) */
  cloakOfDisplacement: boolean
  /** Has the Shield spell ready (used by Mob Attacks) */
  canCastShield: boolean
  notes: string
}

export const PARTY_STORAGE_KEY = 'dm-screen:party'

export function newMember(id: string, overrides: Partial<PartyMember> = {}): PartyMember {
  return {
    id,
    name: '',
    player: '',
    species: '',
    className: '',
    subclass: '',
    level: 1,
    ac: 10,
    hpMax: 10,
    hpCurrent: 10,
    hpTemp: 0,
    speed: 30,
    initiativeBonus: 0,
    passivePerception: 10,
    passiveInsight: 10,
    passiveInvestigation: 10,
    spellSaveDc: null,
    sheetUrl: '',
    cloakOfDisplacement: false,
    canCastShield: false,
    notes: '',
    ...overrides,
  }
}

// Demo party (the same four the widgets have shown so far). Replaced by the DM's own party once edited.
export const DEMO_PARTY: PartyMember[] = [
  newMember('demo-thalia', { name: 'Thalia', className: 'Ranger', level: 5, ac: 16, hpMax: 38, hpCurrent: 34, speed: 35, initiativeBonus: 4, passivePerception: 15, passiveInsight: 12, passiveInvestigation: 11, spellSaveDc: 13 }),
  newMember('demo-grimm', { name: 'Grimm', className: 'Fighter', level: 5, ac: 18, hpMax: 45, hpCurrent: 12, initiativeBonus: 1, passivePerception: 11, passiveInsight: 10, passiveInvestigation: 9 }),
  newMember('demo-ves', { name: 'Ves', className: 'Warlock', level: 5, ac: 14, hpMax: 27, hpCurrent: 27, initiativeBonus: 2, passivePerception: 12, passiveInsight: 11, passiveInvestigation: 10, spellSaveDc: 14, cloakOfDisplacement: true }),
  newMember('demo-orrin', { name: 'Orrin', className: 'Cleric', level: 5, ac: 17, hpMax: 36, hpCurrent: 30, speed: 25, initiativeBonus: 0, passivePerception: 14, passiveInsight: 14, passiveInvestigation: 10, spellSaveDc: 14 }),
]

const int = (v: unknown, fallback: number, min = -Infinity, max = Infinity) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback
}
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback)

/** Cleans one member: fills missing fields, clamps numbers, keeps current HP within max. */
export function normalizeMember(raw: unknown, fallbackId: string): PartyMember {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = newMember(str(r.id) || fallbackId)
  const hpMax = int(r.hpMax, d.hpMax, 1, 9999)
  return {
    id: d.id,
    name: str(r.name).trim() || 'Unnamed',
    player: str(r.player),
    species: str(r.species),
    className: str(r.className),
    subclass: str(r.subclass),
    level: int(r.level, d.level, 1, 20),
    ac: int(r.ac, d.ac, 0, 50),
    hpMax,
    hpCurrent: int(r.hpCurrent, hpMax, 0, hpMax),
    hpTemp: int(r.hpTemp, 0, 0, 9999),
    speed: int(r.speed, d.speed, 0, 500),
    initiativeBonus: int(r.initiativeBonus, 0, -10, 30),
    passivePerception: int(r.passivePerception, 10, 0, 50),
    passiveInsight: int(r.passiveInsight, 10, 0, 50),
    passiveInvestigation: int(r.passiveInvestigation, 10, 0, 50),
    spellSaveDc: r.spellSaveDc === null || r.spellSaveDc === '' || r.spellSaveDc === undefined ? null : int(r.spellSaveDc, 10, 1, 40),
    sheetUrl: safeUrl(str(r.sheetUrl)),
    cloakOfDisplacement: r.cloakOfDisplacement === true,
    canCastShield: r.canCastShield === true,
    notes: str(r.notes),
  }
}

/** Cleans a whole saved party; anything unreadable falls back to an empty party. */
export function normalizeParty(raw: unknown): PartyMember[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  return raw.map((m, i) => {
    let member = normalizeMember(m, `member-${i + 1}`)
    if (seen.has(member.id)) member = { ...member, id: `${member.id}-${i + 1}` }
    seen.add(member.id)
    return member
  })
}

/** True for the built-in demo characters, so they can be cleared in one go. */
export const isDemoMember = (m: PartyMember) => m.id.startsWith('demo-')

/** "Lvl 20 · Aasimar · Paladin / Oath of Devotion" */
export function describeMember(m: PartyMember): string {
  const cls = [m.className, m.subclass].filter(Boolean).join(' / ')
  return [`Lvl ${m.level}`, m.species, cls].filter(Boolean).join(' \u00b7 ')
}

export const PARTY_EXPORT_VERSION = 1

/** A file-friendly copy of the party, for backups or moving to another browser. */
export const exportParty = (party: PartyMember[]) =>
  JSON.stringify({ app: 'dm-screen', kind: 'party', version: PARTY_EXPORT_VERSION, party }, null, 2)

/** Reads an exported party (or a bare array of characters). Throws a readable error if it isn't one. */
export function importParty(text: string): PartyMember[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('That isn\u2019t valid JSON.')
  }
  const list = Array.isArray(data) ? data : (data as { party?: unknown } | null)?.party
  if (!Array.isArray(list)) throw new Error('No party found. Expected a DM Screen party export.')
  if (list.length === 0) throw new Error('The file has no characters in it.')
  return normalizeParty(list)
}

/** Only http(s) links are kept, so a pasted "javascript:" link can't end up in an href. */
export function safeUrl(url: string): string {
  const u = url.trim()
  return /^https?:\/\//i.test(u) ? u : ''
}
