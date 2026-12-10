import { useLocalStorage } from '@mantine/hooks'
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { DEMO_PARTY, normalizeMember, normalizeParty, PARTY_STORAGE_KEY, type PartyMember } from './party'

interface PartyApi {
  party: PartyMember[]
  addMember: (member: PartyMember) => void
  updateMember: (member: PartyMember) => void
  removeMember: (id: string) => void
  /** Replaces the whole party (import, clear). */
  replaceParty: (members: PartyMember[]) => void
}

const PartyContext = createContext<PartyApi | null>(null)

/** One party for the whole app, saved in localStorage so it survives reloads. */
export function PartyProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useLocalStorage<unknown>({
    key: PARTY_STORAGE_KEY,
    defaultValue: DEMO_PARTY,
    getInitialValueInEffect: false,
  })
  const party = useMemo(() => normalizeParty(stored), [stored])

  const save = useCallback((next: (current: PartyMember[]) => PartyMember[]) => setStored((s: unknown) => next(normalizeParty(s))), [setStored])

  const api = useMemo<PartyApi>(
    () => ({
      party,
      addMember: (m) => save((p) => [...p, normalizeMember(m, m.id)]),
      updateMember: (m) => save((p) => p.map((x) => (x.id === m.id ? normalizeMember(m, m.id) : x))),
      removeMember: (id) => save((p) => p.filter((x) => x.id !== id)),
      replaceParty: (members) => save(() => normalizeParty(members)),
    }),
    [party, save],
  )
  return <PartyContext.Provider value={api}>{children}</PartyContext.Provider>
}

export function useParty(): PartyApi {
  const ctx = useContext(PartyContext)
  if (!ctx) throw new Error('useParty must be used inside <PartyProvider>')
  return ctx
}
