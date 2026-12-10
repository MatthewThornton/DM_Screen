// 3D dice via @3d-dice/dice-box (MIT, https://github.com/3d-dice/dice-box).
// The library (BabylonJS + AmmoJS physics) is loaded on the first roll, so it never slows the page load.
// Its static assets live in public/assets/dice-box/, copied from node_modules/@3d-dice/dice-box/dist/assets
// (the package's own postinstall copier is skipped; re-copy after upgrading the package).

import type DiceBox from '@3d-dice/dice-box'
import type { RolledGroup } from './dicePool'

export const DICE_OVERLAY_ID = 'dice-box-overlay'

/** How long the dice stay on screen after they settle. */
const LINGER_MS = 2500

let boxPromise: Promise<DiceBox> | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined
let rollCount = 0

function getBox(): Promise<DiceBox> {
  boxPromise ??= (async () => {
    const [{ default: Box }] = await Promise.all([
      import('@3d-dice/dice-box'),
      import('@3d-dice/dice-box/dist/style.css'),
    ])
    const box = new Box({
      container: `#${DICE_OVERLAY_ID}`,
      assetPath: '/assets/dice-box/',
      theme: 'default',
      themeColor: '#9c0c1a', // crimson-8 from the app theme
      scale: 6,
    })
    await box.init()
    return box
  })().catch((err: unknown) => {
    boxPromise = null // let a later roll try again
    throw err
  })
  return boxPromise
}

/** Throws the notation (e.g. ["3d4", "1d6"]) across the screen; resolves with each die's result. */
export async function roll3d(notations: string[]): Promise<RolledGroup[]> {
  const box = await getBox()
  clearTimeout(hideTimer)
  const thisRoll = ++rollCount
  box.show()
  const done = new Promise<RolledGroup[]>((resolve) => {
    box.onRollComplete = (groups) =>
      resolve(groups.map((g) => ({ sides: Number(g.sides), rolls: g.rolls.map((r) => r.value) })))
  })
  void box.roll(notations)
  const groups = await done
  if (thisRoll !== rollCount) return groups // a newer roll owns the screen now
  hideTimer = setTimeout(() => {
    box.hide('dice-box-canvas--hide')
    // Remove the dice once the fade-out (1s, from the library's CSS) has finished,
    // unless another roll has started since.
    setTimeout(() => thisRoll === rollCount && box.clear(), 1000)
  }, LINGER_MS)
  return groups
}
