import { MantineProvider } from '@mantine/core'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App'
import { theme } from './theme'

test('renders the application heading', () => {
  const html = renderToStaticMarkup(
    <MantineProvider theme={theme} defaultColorScheme="dark">
      <App />
    </MantineProvider>,
  )
  expect(html).toMatch(/<h1[^>]*>DM Screen<\/h1>/)
})
