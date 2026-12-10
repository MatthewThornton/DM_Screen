import { createTheme, type MantineColorsTuple } from '@mantine/core'

// Deep crimson, the primary accent (buttons, active states).
const crimson: MantineColorsTuple = [
  '#ffe9ea',
  '#fdd2d4',
  '#f4a3a6',
  '#ec7176',
  '#e5474d',
  '#e12d34',
  '#c8202a',
  '#b0141f',
  '#9c0c1a',
  '#7a0612',
]

// Antique gold, for headings, highlights and "magic" accents.
const gold: MantineColorsTuple = [
  '#fdf8e6',
  '#f7edc8',
  '#eedb94',
  '#e5c85c',
  '#ddb830',
  '#d6ab17',
  '#c39a10',
  '#a8840b',
  '#8f7006',
  '#735900',
]

// Background slates: cool, near-black blues instead of Mantine's neutral greys.
// Mantine reads dark[7] as the page body and dark[6] as cards/inputs.
const dark: MantineColorsTuple = [
  '#d5d8e0',
  '#aeb3c0',
  '#8a90a0',
  '#5f6577',
  '#3a3f4e',
  '#2a2e3a',
  '#1e212b',
  '#16181f',
  '#101217',
  '#0b0c10',
]

export const theme = createTheme({
  primaryColor: 'crimson',
  primaryShade: { light: 7, dark: 7 },
  colors: { crimson, gold, dark },
  fontFamily: 'Inter, system-ui, sans-serif',
  headings: {
    fontFamily: 'Cinzel, Georgia, serif',
    fontWeight: '700',
  },
  defaultRadius: 'sm',
  components: {
    Card: {
      defaultProps: { withBorder: true, shadow: 'md', padding: 'md' },
    },
    Paper: {
      defaultProps: { withBorder: true },
    },
  },
})
