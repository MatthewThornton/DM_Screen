// Minimal types for @3d-dice/dice-box 1.1.4 (the package ships none).
// Only what this app uses. Docs: https://fantasticdice.games/docs/usage/config

declare module '@3d-dice/dice-box' {
  export interface DiceBoxRoll {
    sides: number | string
    value: number
    groupId: number
    rollId: number
  }

  export interface DiceBoxGroup {
    qty: number
    sides: number | string
    value: number
    rolls: DiceBoxRoll[]
  }

  export interface DiceBoxConfig {
    container: string
    assetPath: string
    origin?: string
    theme?: string
    themeColor?: string
    scale?: number
    offscreen?: boolean
    enableShadows?: boolean
    onRollComplete?: (results: DiceBoxGroup[]) => void
  }

  export default class DiceBox {
    constructor(config: DiceBoxConfig)
    init(): Promise<DiceBox>
    roll(notation: string | string[]): Promise<unknown>
    clear(): DiceBox
    show(): DiceBox
    hide(className?: string): DiceBox
    getRollResults(): DiceBoxGroup[]
    onRollComplete: (results: DiceBoxGroup[]) => void
  }
}
