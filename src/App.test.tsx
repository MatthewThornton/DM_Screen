import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App'

test('renders the application heading', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>DM Screen</h1>')
})
