import { Text, type TextProps } from '@mantine/core'
import { Fragment } from 'react'

/** Splits "**Bold.** rest" into bold and plain runs. Exported for tests. */
export function parseBold(line: string): { text: string; bold: boolean }[] {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**') ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false },
    )
}

/**
 * Renders SRD text: one paragraph per line break, with **bold** run-ins.
 * `lead` is printed bold before the first line (a stat block entry's name).
 */
export function RichText({ text, lead, ...props }: { text: string; lead?: string } & TextProps) {
  const lines = text.split('\n').filter((l) => l.trim() !== '')
  return (
    <>
      {lines.map((line, i) => (
        <Text key={i} size="sm" mb={4} {...props}>
          {i === 0 && lead && <b>{lead} </b>}
          {parseBold(line).map((run, j) => (
            <Fragment key={j}>{run.bold ? <b>{run.text}</b> : run.text}</Fragment>
          ))}
        </Text>
      ))}
    </>
  )
}
