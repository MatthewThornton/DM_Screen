import { createContext, useContext, useState, type ReactNode } from 'react'

/** The monster open in the stat block, shared so other widgets (e.g. Action Rules) can use it. */
interface SelectedMonster {
  monsterId: string | null
  setMonsterId: (id: string | null) => void
}

const SelectedMonsterContext = createContext<SelectedMonster>({ monsterId: null, setMonsterId: () => {} })

export function SelectedMonsterProvider({ initial = null, children }: { initial?: string | null; children: ReactNode }) {
  const [monsterId, setMonsterId] = useState<string | null>(initial)
  return <SelectedMonsterContext.Provider value={{ monsterId, setMonsterId }}>{children}</SelectedMonsterContext.Provider>
}

export const useSelectedMonster = () => useContext(SelectedMonsterContext)
